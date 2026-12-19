import { fetchWithRetry, sleep } from '../lib/http.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

const ELEDUCK_PAGES = [1, 2];

export async function fetchEleduck() {
  const fetchedAt = new Date().toISOString();
  const results = [];

  for (const page of ELEDUCK_PAGES) {
    const json = await fetchWithRetry(`https://svc.eleduck.com/api/v1/posts?page=${page}`, {
      expectJson: true,
      timeoutMs: 12000,
    });
    const posts = Array.isArray(json?.posts) ? json.posts : [];

    for (const post of posts) {
      if (!post?.id || !post?.title) continue;
      // Skip pinned community rule notices
      if (post.pinned) continue;
      const url = normalizeUrl(`https://eleduck.com/posts/${post.id}`);
      const publishedAt = toIsoTimestamp(post.published_at || post.created_at);
      if (!publishedAt) continue;

      const catName = post?.category?.name || '';
      const tags = Array.isArray(post.tags) ? post.tags.map((t) => t?.name).filter(Boolean) : [];
      if (catName) tags.unshift(catName);

      results.push({
        id: createStableId('eleduck', post.id, url),
        sourceId: 'eleduck',
        sourceName: '电鸭社区',
        sourceType: 'community',
        title: String(post.title).trim(),
        author: post?.user?.nickname || null,
        originalUrl: url,
        summary: makeExcerpt(post.summary || '', 210),
        publishedAt,
        fetchedAt,
        updatedAt: fetchedAt,
        likes: safeNumber(post.upvotes_count),
        replies: safeNumber(post.comments_count),
        views: safeNumber(post.views_count),
        sourceTags: tags,
        isAiSectionHint: false,
      });
    }
    await sleep(250);
  }

  if (results.length === 0) {
    throw new Error('未能从电鸭社区公开接口获取帖子');
  }
  return results;
}
