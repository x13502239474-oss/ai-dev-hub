import { normalizeUrl } from '../lib/sanitize.mjs';

function normalizeTitleKey(title) {
  return (title || '')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .slice(0, 80);
}

export function validatePost(post) {
  if (!post || typeof post !== 'object') return false;
  if (!post.id || !post.sourceId || !post.sourceName) return false;
  if (!post.title || post.title.trim().length < 3) return false;
  if (!post.originalUrl || !/^https?:\/\//i.test(post.originalUrl)) return false;
  if (!post.publishedAt || Number.isNaN(new Date(post.publishedAt).getTime())) return false;
  return true;
}

/**
 * Computes normalized popularity score per platform (0 - 100) using only real engagement data.
 * Returns null if the post has no real engagement metrics (never fabricates engagement).
 */
export function computePopularityScores(posts) {
  const bySourceRaw = new Map();

  const rawEngagement = (post) => {
    const hasLikes = typeof post.likes === 'number';
    const hasReplies = typeof post.replies === 'number';
    const hasViews = typeof post.views === 'number';
    if (!hasLikes && !hasReplies && !hasViews) return null;

    // Weighted log engagement: replies count highest for community discussions
    const likes = hasLikes ? post.likes : 0;
    const replies = hasReplies ? post.replies : 0;
    const views = hasViews ? post.views : 0;
    return Math.log1p(replies * 4 + likes * 2 + views * 0.08);
  };

  for (const post of posts) {
    const raw = rawEngagement(post);
    if (raw === null) continue;
    const list = bySourceRaw.get(post.sourceId) || [];
    list.push(raw);
    bySourceRaw.set(post.sourceId, list);
  }

  const maxBySource = new Map();
  for (const [sourceId, values] of bySourceRaw.entries()) {
    const maxVal = Math.max(...values, 1);
    maxBySource.set(sourceId, maxVal);
  }

  return posts.map((post) => {
    const raw = rawEngagement(post);
    if (raw === null) {
      return { ...post, popularityScore: null };
    }
    const maxVal = maxBySource.get(post.sourceId) || 1;
    // Slight recency boost (within 72h) combined with platform-normalized real engagement
    const ageHours = Math.max(0, (Date.now() - new Date(post.publishedAt).getTime()) / 3600000);
    const recencyFactor = Math.max(0.55, 1 - ageHours / (24 * 20));
    const normalized = Math.min(100, Math.round((raw / maxVal) * 85 * recencyFactor + Math.min(15, raw * 2)));
    return { ...post, popularityScore: normalized };
  });
}

/**
 * Merges newly collected posts with existing history, deduplicating by ID, URL, and same-source title.
 */
export function mergeAndDedupePosts(existingPosts, incomingPosts, retentionDays = 30) {
  const cutoffMs = Date.now() - retentionDays * 24 * 3600 * 1000;
  const byId = new Map();
  const byUrl = new Map();
  const bySourceTitle = new Map();

  const register = (post, isIncoming) => {
    if (!validatePost(post)) return;
    const pubMs = new Date(post.publishedAt).getTime();
    if (pubMs < cutoffMs) return;

    const cleanUrl = normalizeUrl(post.originalUrl);
    if (!cleanUrl) return;
    const normalizedPost = { ...post, originalUrl: cleanUrl };

    const titleKey = `${normalizedPost.sourceId}::${normalizeTitleKey(normalizedPost.title)}`;
    const existing =
      byId.get(normalizedPost.id) ||
      byUrl.get(cleanUrl) ||
      bySourceTitle.get(titleKey);

    if (existing) {
      if (isIncoming) {
        const merged = {
          ...existing,
          ...normalizedPost,
          id: existing.id,
          // Keep original publishedAt and earliest fetchedAt
          publishedAt: existing.publishedAt || normalizedPost.publishedAt,
          fetchedAt: existing.fetchedAt || normalizedPost.fetchedAt,
          updatedAt: normalizedPost.updatedAt || new Date().toISOString(),
          // Preserve real engagement if newly fetched is missing
          likes: normalizedPost.likes ?? existing.likes ?? null,
          replies: normalizedPost.replies ?? existing.replies ?? null,
          views: normalizedPost.views ?? existing.views ?? null,
          summary: normalizedPost.summary || existing.summary,
          tags: normalizedPost.tags?.length ? normalizedPost.tags : existing.tags,
        };
        byId.set(existing.id, merged);
        byUrl.set(cleanUrl, merged);
        bySourceTitle.set(titleKey, merged);
      }
      return;
    }

    byId.set(normalizedPost.id, normalizedPost);
    byUrl.set(cleanUrl, normalizedPost);
    bySourceTitle.set(titleKey, normalizedPost);
  };

  for (const p of existingPosts || []) register(p, false);
  for (const p of incomingPosts || []) register(p, true);

  const mergedList = [...byId.values()].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return computePopularityScores(mergedList);
}
