import { fetchWithRetry, sleep } from '../lib/http.mjs';
import { parseFeedXml } from '../lib/rss.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

const V2EX_JSON_ENDPOINTS = [
  'https://www.v2ex.com/api/topics/latest.json',
  'https://www.v2ex.com/api/topics/hot.json',
  'https://www.v2ex.com/api/topics/show.json?node_name=create',
  'https://www.v2ex.com/api/topics/show.json?node_name=programmer',
];

const V2EX_RSS_FALLBACK = 'https://www.v2ex.com/index.xml';

export async function fetchV2ex() {
  const results = [];
  const fetchedAt = new Date().toISOString();
  let lastErr = null;

  for (const endpoint of V2EX_JSON_ENDPOINTS) {
    try {
      const topics = await fetchWithRetry(endpoint, { expectJson: true, timeoutMs: 6000, maxRetries: 0 });
      if (!Array.isArray(topics)) continue;

      for (const topic of topics) {
        if (!topic?.id || !topic?.title) continue;
        const url = normalizeUrl(topic.url || `https://www.v2ex.com/t/${topic.id}`);
        const publishedAt = toIsoTimestamp(topic.created);
        if (!publishedAt) continue;

        const nodeTitle = topic?.node?.title || topic?.node?.name || '';
        results.push({
          id: createStableId('v2ex', topic.id, url),
          sourceId: 'v2ex',
          sourceName: 'V2EX',
          sourceType: 'community',
          title: String(topic.title).trim(),
          author: topic?.member?.username || null,
          originalUrl: url,
          summary: makeExcerpt(topic.content || '', 210),
          publishedAt,
          fetchedAt,
          updatedAt: fetchedAt,
          likes: null,
          replies: safeNumber(topic.replies),
          views: null,
          sourceTags: nodeTitle ? [nodeTitle] : [],
          isAiSectionHint: /ai|openai|claude|llm|chatgpt/i.test(nodeTitle),
        });
      }
      await sleep(300);
    } catch (err) {
      lastErr = err;
      if (err?.name === 'AbortError' || /abort|timeout|fetch failed/i.test(err?.message || '')) {
        // Host unreachable in current network; fail fast instead of stalling remaining endpoints
        break;
      }
    }
  }

  // Fallback to official XML feed only if JSON returned empty without network abort
  if (results.length === 0 && !(lastErr?.name === 'AbortError' || /abort|timeout/i.test(lastErr?.message || ''))) {
    try {
      const xml = await fetchWithRetry(V2EX_RSS_FALLBACK, { timeoutMs: 9000, maxRetries: 1 });
      const items = parseFeedXml(xml);
      for (const item of items) {
        const url = normalizeUrl(item.url);
        const publishedAt = toIsoTimestamp(item.publishedAt);
        if (!url || !item.title || !publishedAt) continue;
        results.push({
          id: createStableId('v2ex', item.id, url),
          sourceId: 'v2ex',
          sourceName: 'V2EX',
          sourceType: 'community',
          title: item.title.trim(),
          author: item.author || null,
          originalUrl: url,
          summary: makeExcerpt(item.summary, 210),
          publishedAt,
          fetchedAt,
          updatedAt: fetchedAt,
          likes: null,
          replies: null,
          views: null,
          sourceTags: item.categories || [],
          isAiSectionHint: false,
        });
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (results.length === 0) {
    throw lastErr || new Error('V2EX 公开接口当前无法访问（网络超时或受限）');
  }
  return results;
}
