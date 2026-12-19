import { fetchWithRetry, sleep } from '../lib/http.mjs';
import { parseFeedXml } from '../lib/rss.mjs';
import { createStableId, makeExcerpt, normalizeUrl, toIsoTimestamp } from '../lib/sanitize.mjs';

const LINUXDO_FEEDS = [
  'https://linux.do/latest.rss',
  'https://linux.do/top.rss',
];

export async function fetchLinuxDo() {
  const results = [];
  const fetchedAt = new Date().toISOString();
  let lastErr = null;

  for (const feedUrl of LINUXDO_FEEDS) {
    try {
      const xml = await fetchWithRetry(feedUrl, { timeoutMs: 6000, maxRetries: 0 });
      const items = parseFeedXml(xml);

      for (const item of items) {
        const url = normalizeUrl(item.url);
        const publishedAt = toIsoTimestamp(item.publishedAt);
        if (!url || !item.title || !publishedAt) continue;

        // Extract Discourse topic id from /t/slug/12345 if available
        const idMatch = url.match(/\/t\/(?:[^/]+\/)?(\d+)/);
        const rawId = idMatch ? idMatch[1] : item.id;

        results.push({
          id: createStableId('linuxdo', rawId, url),
          sourceId: 'linuxdo',
          sourceName: 'Linux DO',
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
      await sleep(300);
    } catch (err) {
      lastErr = err;
      if (err?.name === 'AbortError' || err?.status === 403 || /abort|timeout|限制/i.test(err?.message || '')) {
        break;
      }
    }
  }

  if (results.length === 0) {
    throw lastErr || new Error('Linux DO 官方 RSS 当前无法访问（网络超时或 Cloudflare 限制）');
  }
  return results;
}
