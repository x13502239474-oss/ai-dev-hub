import { fetchWithRetry, sleep } from '../lib/http.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

const JUEJIN_CATE_API = 'https://api.juejin.cn/recommend_api/v1/article/recommend_cate_feed';
const JUEJIN_PIN_API = 'https://api.juejin.cn/recommend_api/v1/short_msg/recommend';

// Verified Juejin public category IDs: AI (6809637773935378440), Frontend (6809637767543259144), Backend (6809637769959178254)
const CATEGORY_FEEDS = [
  { cate_id: '6809637773935378440', sort_type: 200, limit: 25, isAi: true },
  { cate_id: '6809637773935378440', sort_type: 300, limit: 25, isAi: true },
  { cate_id: '6809637767543259144', sort_type: 300, limit: 20, isAi: false },
  { cate_id: '6809637769959178254', sort_type: 300, limit: 20, isAi: false },
];

export async function fetchJuejin() {
  const results = [];
  const fetchedAt = new Date().toISOString();

  for (const feed of CATEGORY_FEEDS) {
    try {
      const json = await fetchWithRetry(JUEJIN_CATE_API, {
        method: 'POST',
        expectJson: true,
        body: JSON.stringify({
          id_type: 2,
          sort_type: feed.sort_type,
          cate_id: feed.cate_id,
          cursor: '0',
          limit: feed.limit,
        }),
      });

      const items = Array.isArray(json?.data) ? json.data : [];
      for (const item of items) {
        const info = item?.article_info;
        if (!info?.article_id || !info?.title) continue;
        const url = normalizeUrl(`https://juejin.cn/post/${info.article_id}`);
        const publishedAt = toIsoTimestamp(info.ctime || info.rtime);
        if (!publishedAt) continue;

        const tags = Array.isArray(item.tags)
          ? item.tags.map((t) => t?.tag_name).filter(Boolean)
          : [];

        results.push({
          id: createStableId('juejin', info.article_id, url),
          sourceId: 'juejin',
          sourceName: '稀土掘金',
          sourceType: 'community',
          title: info.title.trim(),
          author: item?.author_user_info?.user_name || null,
          originalUrl: url,
          summary: makeExcerpt(info.brief_content || '', 210),
          publishedAt,
          fetchedAt,
          updatedAt: fetchedAt,
          likes: safeNumber(info.digg_count),
          replies: safeNumber(info.comment_count),
          views: safeNumber(info.view_count),
          sourceTags: tags,
          isAiSectionHint: feed.isAi,
        });
      }
      await sleep(250);
    } catch {
      // Partial feed failure shouldn't break other Juejin feeds
    }
  }

  // Also fetch Juejin 沸点 (short community discussions)
  try {
    const pinJson = await fetchWithRetry(JUEJIN_PIN_API, {
      method: 'POST',
      expectJson: true,
      body: JSON.stringify({
        id_type: 4,
        sort_type: 300,
        cursor: '0',
        limit: 25,
      }),
    });

    const pins = Array.isArray(pinJson?.data) ? pinJson.data : [];
    for (const item of pins) {
      const info = item?.msg_Info;
      if (!info?.msg_id || !info?.content) continue;
      // Clean Juejin internal topic markup like [7210228048107896891#每日快讯#]
      const cleanedContent = info.content.replace(/\[\d+#([^#\]]+)#\]/g, '#$1#').trim();
      const lines = cleanedContent
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const meaningfulLine =
        lines.find((l) => l.replace(/#[^#]+#/g, '').trim().length >= 6) || lines[0] || '';
      const cleanTitleLine = meaningfulLine.replace(/^#[^#]+#\s*/, '').trim() || meaningfulLine;
      if (cleanTitleLine.length < 6) continue;

      const title = cleanTitleLine.length > 72 ? `${cleanTitleLine.slice(0, 72)}…` : cleanTitleLine;
      const url = normalizeUrl(`https://juejin.cn/pin/${info.msg_id}`);
      const publishedAt = toIsoTimestamp(info.ctime);
      if (!publishedAt) continue;

      const topicTitle = item?.topic?.title ? [item.topic.title] : [];

      results.push({
        id: createStableId('juejin', `pin_${info.msg_id}`, url),
        sourceId: 'juejin',
        sourceName: '稀土掘金',
        sourceType: 'community',
        title,
        author: item?.author_user_info?.user_name || null,
        originalUrl: url,
        summary: makeExcerpt(cleanedContent, 210),
        publishedAt,
        fetchedAt,
        updatedAt: fetchedAt,
        likes: safeNumber(info.digg_count),
        replies: safeNumber(info.comment_count),
        views: null,
        sourceTags: ['沸点', ...topicTitle],
        isAiSectionHint: false,
      });
    }
  } catch {
    // Non-fatal if pins fail
  }

  if (results.length === 0) {
    throw new Error('未能从稀土掘金公开接口获取到有效条目');
  }
  return results;
}
