import { fetchWithRetry, sleep } from '../lib/http.mjs';
import { createStableId, makeExcerpt, normalizeUrl, safeNumber, toIsoTimestamp } from '../lib/sanitize.mjs';

/**
 * Curated official AI coding tools, CLI agents, MCP servers, and PWA frameworks on GitHub.
 * Strictly categorized as open-source projects / releases — NEVER mixed into community posts.
 */
const TRACKED_REPOS = [
  { repo: 'openai/codex', category: 'AI 编程工具' },
  { repo: 'anthropics/claude-code', category: 'AI 编程工具' },
  { repo: 'google-gemini/gemini-cli', category: 'AI 编程工具' },
  { repo: 'cline/cline', category: 'AI 编程工具' },
  { repo: 'RooCodeInc/Roo-Code', category: 'AI 编程工具' },
  { repo: 'anomalyco/opencode', category: 'AI 编程工具' },
  { repo: 'continuedev/continue', category: 'AI 编程工具' },
  { repo: 'Aider-AI/aider', category: 'AI 编程工具' },
  { repo: 'modelcontextprotocol/servers', category: 'MCP Servers' },
  { repo: 'browser-use/browser-use', category: 'AI Agent' },
  { repo: 'openclaw/openclaw', category: 'AI Agent' },
  { repo: 'langchain-ai/langgraph', category: 'AI 编程框架' },
  { repo: 'vercel/ai', category: 'AI 编程框架' },
  { repo: 'vite-pwa/vite-plugin-pwa', category: 'PWA 开发工具' },
  { repo: 'langgenius/dify', category: 'AI 自动化工具' },
];

export async function fetchGitHubProjects() {
  const token = process.env.GITHUB_TOKEN || '';
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const results = [];
  let rateLimited = false;

  for (const entry of TRACKED_REPOS) {
    if (rateLimited) break;
    try {
      const repoData = await fetchWithRetry(`https://api.github.com/repos/${entry.repo}`, {
        headers,
        expectJson: true,
        timeoutMs: 10000,
        maxRetries: 1,
      });

      let latestVersion = null;
      let releaseUrl = null;
      let releasedAt = null;
      // Only fetch latest release when authenticated OR for first 8 repos to conserve unauthenticated rate limit
      if (token || results.length < 6) {
        try {
          const rel = await fetchWithRetry(`https://api.github.com/repos/${entry.repo}/releases/latest`, {
            headers,
            expectJson: true,
            timeoutMs: 8000,
            maxRetries: 0,
          });
          latestVersion = rel?.tag_name || rel?.name || null;
          releaseUrl = normalizeUrl(rel?.html_url || '') || null;
          releasedAt = toIsoTimestamp(rel?.published_at);
        } catch {
          // Repo may have no formal GitHub Release; leave latestVersion null
        }
      }

      const url = normalizeUrl(repoData.html_url || `https://github.com/${entry.repo}`);
      results.push({
        id: createStableId('github', repoData.full_name || entry.repo, url),
        sourceId: 'github',
        sourceName: 'GitHub',
        itemType: latestVersion ? 'release' : 'repository',
        name: repoData.full_name || entry.repo,
        description: makeExcerpt(repoData.description || '', 200),
        url,
        language: repoData.language || null,
        stars: safeNumber(repoData.stargazers_count),
        updatedAt: toIsoTimestamp(repoData.pushed_at || repoData.updated_at),
        latestVersion,
        releaseUrl,
        releasedAt,
        category: entry.category,
        topics: Array.isArray(repoData.topics) ? repoData.topics.slice(0, 6) : [],
      });
      await sleep(180);
    } catch (err) {
      if (err?.status === 403 || err?.status === 429) {
        rateLimited = true;
      }
      // Continue with remaining repos if 404 (renamed/unavailable)
    }
  }

  if (results.length === 0) {
    throw new Error(
      rateLimited
        ? 'GitHub API 未认证请求达到小时限额（在 GitHub Actions 中使用 GITHUB_TOKEN 可自动提升至 1000 次/小时）'
        : '未能从 GitHub 官方 API 获取项目数据'
    );
  }

  return results;
}

export async function fetchHelloGitHubProjects() {
  const results = [];

  for (const page of [1, 2]) {
    const json = await fetchWithRetry(`https://api.hellogithub.com/v1/?sort_by=featured&page=${page}`, {
      expectJson: true,
      timeoutMs: 12000,
    });

    const items = Array.isArray(json?.data) ? json.data : [];
    for (const item of items) {
      if (!item?.full_name || !item?.title) continue;
      const text = `${item.full_name} ${item.title} ${item.summary || ''} ${item.primary_lang || ''}`.toLowerCase();
      // Keep AI / Agent / Dev / Coding / Automation / Web projects
      const relevant =
        /(ai|llm|agent|mcp|rag|gpt|claude|gemini|deepseek|qwen|模型|编程|代码|开发|cli|ide|pwa|react|vue|python|typescript|自动化|开源|工具)/i.test(
          text
        );
      if (!relevant) continue;

      const repoUrl = normalizeUrl(`https://github.com/${item.full_name}`);
      results.push({
        id: createStableId('hellogithub', item.item_id || item.full_name, repoUrl),
        sourceId: 'hellogithub',
        sourceName: 'HelloGitHub',
        itemType: 'repository',
        name: item.full_name,
        description: makeExcerpt(item.title || item.summary || '', 200),
        url: repoUrl,
        language: item.primary_lang || null,
        stars: safeNumber(item.stars),
        updatedAt: toIsoTimestamp(item.updated_at || item.publish_at) || new Date().toISOString(),
        latestVersion: null,
        releaseUrl: null,
        releasedAt: null,
        category: /(agent|mcp|rag|llm|大模型|模型|ai)/i.test(text) ? 'AI 开源项目' : '开发工具',
        topics: [item.primary_lang].filter(Boolean),
      });
    }
    await sleep(250);
  }

  if (results.length === 0) {
    throw new Error('未能从 HelloGitHub 公开接口获取到 AI/开发开源项目');
  }

  return results;
}
