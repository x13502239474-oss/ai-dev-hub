import { fetchWithRetry } from '../lib/http.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

const CSDN_HOT_API = 'https://blog.csdn.net/phoenix/web/blog/hot-rank?page=0&pageSize=40&type=';

export async function fetchCsdn() {
  const fetchedAt = new Date().toISOString();
  const json = await fetchWithRetry(CSDN_HOT_API, { expectJson: true });
  const items = Array.isArray(json?.data) ? json.data : [];

  const results = [];
  for (const item of items) {
    if (!item?.articleTitle || !item?.articleDetailUrl) continue;
    const url = normalizeUrl(item.articleDetailUrl);
    if (!url) continue;

    // CSDN hot-rank exposes period (YYYY-MM-DD-HH) or createTime if available
    const publishedAt =
      toIsoTimestamp(item.createTime) ||
      (item.period
        ? toIsoTimestamp(item.period.replace(/^(\d{4}-\d{2}-\d{2})-(\d{2})$/, '$1T$2:00:00+08:00'))
        : null) ||
      fetchedAt;

    results.push({
      id: createStableId('csdn', item.productId, url),
      sourceId: 'csdn',
      sourceName: 'CSDN',
      sourceType: 'community',
      title: String(item.articleTitle).trim(),
      author: item.nickName || item.userName || null,
      originalUrl: url,
      summary: makeExcerpt(item.articleSummary || item.desc || '', 210),
      publishedAt,
      fetchedAt,
      updatedAt: fetchedAt,
      likes: safeNumber(item.favorCount),
      replies: safeNumber(item.commentCount),
      views: safeNumber(item.viewCount),
      sourceTags: item.productType ? [item.productType] : [],
      isAiSectionHint: false,
    });
  }

  if (results.length === 0) {
    throw new Error('未能从 CSDN 公开热榜接口获取有效条目');
  }
  return results;
}
