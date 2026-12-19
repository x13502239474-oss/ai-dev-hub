import { fetchWithRetry } from '../lib/http.mjs';
import { parseFeedXml } from '../lib/rss.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

async function fetchGenericFeed({ sourceId, sourceName, feedUrl, defaultTags = [], isAiHint = false }) {
  const fetchedAt = new Date().toISOString();
  const xml = await fetchWithRetry(feedUrl, { timeoutMs: 12000, maxRetries: 2 });
  const items = parseFeedXml(xml);

  const results = [];
  for (const item of items) {
    const url = normalizeUrl(item.url);
    const title = (item.title || '').trim();
    const publishedAt = toIsoTimestamp(item.publishedAt);
    if (!url || !title || !publishedAt) continue;

    results.push({
      id: createStableId(sourceId, null, url),
      sourceId,
      sourceName,
      sourceType: 'community',
      title,
      author: item.author ? String(item.author).trim() : null,
      originalUrl: url,
      summary: makeExcerpt(item.summary || '', 210),
      publishedAt,
      fetchedAt,
      updatedAt: fetchedAt,
      likes: safeNumber(item.diggs),
      replies: safeNumber(item.comments),
      views: safeNumber(item.views),
      sourceTags: [...defaultTags, ...(item.categories || [])].filter(Boolean),
      isAiSectionHint: isAiHint,
    });
  }

  if (results.length === 0) {
    throw new Error(`${sourceName} RSS 未解析出有效条目`);
  }
  return results;
}

export function fetchSegmentFault() {
  return fetchGenericFeed({
    sourceId: 'segmentfault',
    sourceName: '思否 SegmentFault',
    feedUrl: 'https://segmentfault.com/feeds',
    defaultTags: ['问答'],
  });
}

export function fetchOsChina() {
  return fetchGenericFeed({
    sourceId: 'oschina',
    sourceName: '开源中国 OSCHINA',
    feedUrl: 'https://www.oschina.net/news/rss',
    defaultTags: ['开源'],
  });
}

export function fetchCnblogs() {
  return fetchGenericFeed({
    sourceId: 'cnblogs',
    sourceName: '博客园',
    feedUrl: 'https://feed.cnblogs.com/blog/sitehome/rss',
  });
}

export function fetchSspai() {
  return fetchGenericFeed({
    sourceId: 'sspai',
    sourceName: '少数派',
    feedUrl: 'https://sspai.com/feed',
    defaultTags: ['效率工具'],
  });
}

export function fetchInfoQ() {
  return fetchGenericFeed({
    sourceId: 'infoq',
    sourceName: 'InfoQ 中文',
    feedUrl: 'https://www.infoq.cn/feed',
  });
}

export function fetchRuanyifeng() {
  return fetchGenericFeed({
    sourceId: 'ruanyifeng',
    sourceName: '阮一峰科技爱好者周刊',
    feedUrl: 'https://www.ruanyifeng.com/blog/atom.xml',
    defaultTags: ['科技周刊'],
    isAiHint: true,
  });
}
