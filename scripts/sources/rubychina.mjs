import { fetchWithRetry } from '../lib/http.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

const RUBYCHINA_API = 'https://ruby-china.org/api/v3/topics.json?limit=35';

export async function fetchRubyChina() {
  const fetchedAt = new Date().toISOString();
  const json = await fetchWithRetry(RUBYCHINA_API, { expectJson: true });
  const topics = Array.isArray(json?.topics) ? json.topics : [];

  const results = [];
  for (const topic of topics) {
    if (!topic?.id || !topic?.title) continue;
    const url = normalizeUrl(`https://ruby-china.org/topics/${topic.id}`);
    const publishedAt = toIsoTimestamp(topic.created_at);
    if (!publishedAt) continue;

    results.push({
      id: createStableId('rubychina', topic.id, url),
      sourceId: 'rubychina',
      sourceName: 'Ruby China',
      sourceType: 'community',
      title: String(topic.title).trim(),
      author: topic?.user?.name || topic?.user?.login || null,
      originalUrl: url,
      summary: makeExcerpt(topic.node_name ? `[${topic.node_name}] ${topic.title}` : topic.title, 180),
      publishedAt,
      fetchedAt,
      updatedAt: fetchedAt,
      likes: safeNumber(topic.likes_count),
      replies: safeNumber(topic.replies_count),
      views: safeNumber(topic.hits),
      sourceTags: topic.node_name ? [topic.node_name] : [],
      isAiSectionHint: false,
    });
  }

  if (results.length === 0) {
    throw new Error('未能从 Ruby China 官方 API 获取主题');
  }
  return results;
}
