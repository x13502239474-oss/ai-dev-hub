/**
 * Rule-based Daily Developer Digest generator (no paid LLM APIs).
 * Retains up to 30 days of real digests and explicitly marks insufficient data.
 */

function getChinaDateString(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

function toDigestPostItem(post) {
  return {
    id: post.id,
    title: post.title,
    sourceId: post.sourceId,
    sourceName: post.sourceName,
    author: post.author ?? null,
    summary: post.summary || '',
    originalUrl: post.originalUrl,
    publishedAt: post.publishedAt,
    likes: post.likes ?? null,
    replies: post.replies ?? null,
    views: post.views ?? null,
    tags: post.tags || [],
  };
}

function toDigestProjectItem(project) {
  return {
    id: project.id,
    name: project.name,
    description: project.description || '',
    url: project.url,
    language: project.language ?? null,
    stars: project.stars ?? null,
    latestVersion: project.latestVersion ?? null,
    category: project.category || 'AI 编程工具',
  };
}

export function generateDailyDigest(posts, projects, existingHistory = [], maxHistoryDays = 30) {
  const today = getChinaDateString(new Date());
  const nowMs = Date.now();
  const window48h = 48 * 3600 * 1000;
  const window7d = 7 * 24 * 3600 * 1000;

  const recent48h = posts.filter((p) => nowMs - new Date(p.publishedAt).getTime() <= window48h);
  const candidatePool =
    recent48h.length >= 6
      ? recent48h
      : posts.filter((p) => nowMs - new Date(p.publishedAt).getTime() <= window7d);

  const usedWindowLabel = recent48h.length >= 6 ? '最近 48 小时' : '最近 7 天（当日新增不足，自动扩展窗口）';
  const insufficientData = recent48h.length < 4;

  const byHot = [...candidatePool].sort((a, b) => {
    const scoreA = (a.popularityScore ?? 0) * 0.7 + (a.relevanceScore ?? 0) * 0.3;
    const scoreB = (b.popularityScore ?? 0) * 0.7 + (b.relevanceScore ?? 0) * 0.3;
    return scoreB - scoreA;
  });

  const hotDiscussions = byHot.slice(0, 6).map(toDigestPostItem);

  const toolUpdates = candidatePool
    .filter((p) => (p.tools || []).length > 0)
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
    .slice(0, 5)
    .map(toDigestPostItem);

  const modelDiscussions = candidatePool
    .filter((p) => (p.models || []).length > 0)
    .sort((a, b) => (b.popularityScore ?? b.relevanceScore ?? 0) - (a.popularityScore ?? a.relevanceScore ?? 0))
    .slice(0, 5)
    .map(toDigestPostItem);

  const devPractices = candidatePool
    .filter((p) => (p.practiceCategories || []).length > 0 || p.category === 'dev-practice' || p.category === 'indie-dev')
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
    .slice(0, 5)
    .map(toDigestPostItem);

  const openSourceProjects = [...(projects || [])]
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, 5)
    .map(toDigestProjectItem);

  const hotIds = new Set(hotDiscussions.map((x) => x.id));
  const worthReading = candidatePool
    .filter((p) => !hotIds.has(p.id) && (p.summary || '').length >= 30)
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
    .slice(0, 5)
    .map(toDigestPostItem);

  const todayEntry = {
    date: today,
    generatedAt: new Date().toISOString(),
    windowLabel: usedWindowLabel,
    insufficientData,
    notice: insufficientData
      ? '今日新采集到的高相关讨论帖子数量较少，已展示近 7 天真实帖子，绝不编造补齐。'
      : `基于 ${candidatePool.length} 条真实社区帖子与 ${projects.length} 个开源项目自动汇总生成。`,
    stats: {
      totalPostsEvaluated: candidatePool.length,
      recent48hCount: recent48h.length,
      sourcesCount: new Set(candidatePool.map((p) => p.sourceId)).size,
      projectsCount: openSourceProjects.length,
    },
    sections: {
      hotDiscussions,
      toolUpdates,
      modelDiscussions,
      devPractices,
      openSourceProjects,
      worthReading,
    },
  };

  const filteredHistory = (existingHistory || []).filter((item) => item && item.date && item.date !== today);
  const combined = [todayEntry, ...filteredHistory]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, maxHistoryDays);

  return {
    updatedAt: new Date().toISOString(),
    latestDate: today,
    digests: combined,
  };
}
