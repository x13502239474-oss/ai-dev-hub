/**
 * Rule-based local classifier and relevance scorer for AI Dev Hub.
 * Zero paid AI APIs — purely deterministic keyword & signal matching.
 */

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasKeyword(haystackLower, rawKeyword) {
  const kw = rawKeyword.toLowerCase().trim();
  if (!kw) return false;
  // For short ASCII keywords (<= 4 chars like "gpt", "mcp", "rag", "pwa", "glm", "agy", "o1", "o3"),
  // require ASCII word boundaries so we don't match substrings inside unrelated English words.
  if (/^[a-z0-9.+-]+$/i.test(kw) && kw.length <= 4) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegex(kw)}(?![a-z0-9])`, 'i');
    return re.test(haystackLower);
  }
  return haystackLower.includes(kw);
}

export function classifyPost(rawPost, keywordsConfig, categoriesConfig) {
  const title = (rawPost.title || '').trim();
  const summary = (rawPost.summary || '').trim();
  const sourceTags = Array.isArray(rawPost.sourceTags) ? rawPost.sourceTags : [];

  const titleLower = title.toLowerCase();
  const fullTextLower = `${title} ${summary} ${sourceTags.join(' ')}`.toLowerCase();

  // 1. Check exclusion patterns (recruitment, ads, spam)
  const excludeHits = (keywordsConfig.excludePatterns || []).filter((p) =>
    hasKeyword(titleLower, p)
  );
  const isExcluded = excludeHits.length > 0;

  // 2. Match AI coding tools
  const matchedTools = [];
  for (const tool of keywordsConfig.tools || []) {
    if (tool.aliases.some((alias) => hasKeyword(fullTextLower, alias))) {
      matchedTools.push(tool.id);
    }
  }

  // 3. Match LLM models (multi-model supported)
  const matchedModels = [];
  for (const model of keywordsConfig.models || []) {
    if (model.aliases.some((alias) => hasKeyword(fullTextLower, alias))) {
      matchedModels.push(model.id);
    }
  }

  // 4. Match practice categories
  const matchedPractice = [];
  for (const cat of categoriesConfig.practiceCategories || []) {
    if (cat.keywords.some((kw) => hasKeyword(fullTextLower, kw))) {
      matchedPractice.push(cat.id);
    }
  }

  // 5. Match discussion topics
  const matchedTopics = [];
  for (const topic of categoriesConfig.discussionTopics || []) {
    if (topic.keywords.some((kw) => hasKeyword(fullTextLower, kw))) {
      matchedTopics.push(topic.id);
    }
  }

  // 6. Match strong & secondary AI coding relevance signals
  let strongHitsTitle = 0;
  let strongHitsBody = 0;
  for (const sig of keywordsConfig.strongAiCodingSignals || []) {
    if (hasKeyword(titleLower, sig)) strongHitsTitle++;
    else if (hasKeyword(fullTextLower, sig)) strongHitsBody++;
  }

  let secondaryHits = 0;
  for (const sig of keywordsConfig.secondaryDevSignals || []) {
    if (hasKeyword(fullTextLower, sig)) secondaryHits++;
  }

  let expHits = 0;
  const matchedExpTags = [];
  for (const kw of keywordsConfig.experienceKeywords || []) {
    if (hasKeyword(fullTextLower, kw)) {
      expHits++;
      if (matchedExpTags.length < 3) matchedExpTags.push(kw);
    }
  }

  // 7. Compute deterministic relevance score (0 - 100)
  // Guard against matching random generic "AI" without dev context
  let score = 0;
  score += Math.min(40, matchedTools.length * 22);
  score += Math.min(28, matchedModels.length * 14);
  score += Math.min(36, strongHitsTitle * 18);
  score += Math.min(18, strongHitsBody * 9);
  score += Math.min(18, secondaryHits * 6);
  score += Math.min(12, expHits * 4);
  if (rawPost.isAiSectionHint) {
    score += 18;
  }
  if (isExcluded) {
    score = Math.max(0, score - 60);
  }
  score = Math.min(100, Math.round(score));

  // 8. Determine primary category
  let primaryCategory = 'ai-coding';
  if (matchedTools.length > 0 && matchedTopics.includes('tool-comparison')) {
    primaryCategory = 'tool-experience';
  } else if (matchedTools.length > 0) {
    primaryCategory = 'ai-tools';
  } else if (matchedModels.length > 0) {
    primaryCategory = 'llm-models';
  } else if (matchedPractice.includes('ai-agent') || matchedPractice.includes('mcp') || matchedPractice.includes('rag')) {
    primaryCategory = 'ai-agent';
  } else if (matchedPractice.includes('indie-dev') || matchedPractice.includes('saas') || matchedPractice.includes('monetization')) {
    primaryCategory = 'indie-dev';
  } else if (matchedPractice.includes('open-source')) {
    primaryCategory = 'open-source';
  } else if (matchedPractice.length > 0) {
    primaryCategory = 'dev-practice';
  }

  // 9. Build clean tags (deduplicated, max 6)
  const tagSet = new Set();
  for (const tid of matchedTools) {
    const t = keywordsConfig.tools.find((x) => x.id === tid);
    if (t) tagSet.add(t.shortName);
  }
  for (const mid of matchedModels) {
    const m = keywordsConfig.models.find((x) => x.id === mid);
    if (m && m.id !== 'other-models') tagSet.add(m.name);
  }
  for (const cid of matchedPractice.slice(0, 2)) {
    const c = categoriesConfig.practiceCategories.find((x) => x.id === cid);
    if (c) tagSet.add(c.name);
  }
  for (const kw of matchedExpTags) {
    if (tagSet.size < 6) tagSet.add(kw);
  }
  for (const st of sourceTags) {
    if (tagSet.size < 6 && st && st.length <= 16) tagSet.add(st.trim());
  }

  // 10. Decide whether the post passes our AI Developer Community relevance gate
  const hasRealAiDevSignal =
    matchedTools.length > 0 ||
    matchedModels.length > 0 ||
    strongHitsTitle > 0 ||
    (strongHitsBody > 0 && (secondaryHits > 0 || rawPost.isAiSectionHint)) ||
    (rawPost.isAiSectionHint && score >= 28) ||
    (matchedPractice.includes('indie-dev') && secondaryHits >= 2 && score >= 24);

  const accepted = !isExcluded && hasRealAiDevSignal && score >= 20;

  return {
    accepted,
    isExcluded,
    relevanceScore: score,
    category: primaryCategory,
    practiceCategories: matchedPractice,
    discussionTopics: matchedTopics,
    tools: matchedTools,
    models: matchedModels,
    tags: [...tagSet].slice(0, 6),
  };
}
