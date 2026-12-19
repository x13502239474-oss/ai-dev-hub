import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyPost } from './classifiers/classifier.mjs';
import { mergeAndDedupePosts } from './processors/dedupe.mjs';
import { generateDailyDigest } from './processors/digest.mjs';
import { fetchJuejin } from './sources/juejin.mjs';
import { fetchV2ex } from './sources/v2ex.mjs';
import { fetchLinuxDo } from './sources/linuxdo.mjs';
import { fetchCsdn } from './sources/csdn.mjs';
import {
  fetchSegmentFault,
  fetchOsChina,
  fetchCnblogs,
  fetchSspai,
  fetchInfoQ,
  fetchRuanyifeng,
} from './sources/rss-sources.mjs';
import { fetchEleduck } from './sources/eleduck.mjs';
import { fetchRubyChina } from './sources/rubychina.mjs';
import { fetchGitHubProjects, fetchHelloGitHubProjects } from './sources/projects.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_DIR = path.join(ROOT_DIR, 'config');
const DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const DRY_RUN = process.argv.includes('--dry-run');

const COMMUNITY_ADAPTERS = {
  juejin: fetchJuejin,
  v2ex: fetchV2ex,
  linuxdo: fetchLinuxDo,
  segmentfault: fetchSegmentFault,
  csdn: fetchCsdn,
  oschina: fetchOsChina,
  cnblogs: fetchCnblogs,
  eleduck: fetchEleduck,
  rubychina: fetchRubyChina,
  sspai: fetchSspai,
  infoq: fetchInfoQ,
  ruanyifeng: fetchRuanyifeng,
};

const PROJECT_ADAPTERS = {
  github: fetchGitHubProjects,
  hellogithub: fetchHelloGitHubProjects,
};

async function readJsonSafe(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJsonIfChanged(filePath, data) {
  const nextContent = `${JSON.stringify(data, null, 2)}\n`;
  if (DRY_RUN) return;
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, nextContent, 'utf8');
}

function mergeProjects(existing, incoming) {
  const map = new Map();
  for (const p of existing || []) {
    if (p?.name && p?.url) map.set(p.name.toLowerCase(), p);
  }
  for (const p of incoming || []) {
    if (!p?.name || !p?.url) continue;
    const key = p.name.toLowerCase();
    const prev = map.get(key);
    // Prefer GitHub official metadata over HelloGitHub when both describe same repo,
    // while keeping Chinese description from HelloGitHub if GitHub description is English
    if (prev && prev.sourceId === 'github' && p.sourceId === 'hellogithub') {
      map.set(key, {
        ...prev,
        description: p.description || prev.description,
      });
    } else if (prev && prev.sourceId === 'hellogithub' && p.sourceId === 'github') {
      map.set(key, {
        ...p,
        description: prev.description || p.description,
      });
    } else {
      map.set(key, {
        ...(prev || {}),
        ...p,
        latestVersion: p.latestVersion ?? prev?.latestVersion ?? null,
        stars: p.stars ?? prev?.stars ?? null,
      });
    }
  }
  return [...map.values()].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
}

function computeTrendingKeywords(posts, keywordsConfig) {
  const counts = new Map();
  const bump = (kw) => {
    if (!kw || kw.length < 2) return;
    counts.set(kw, (counts.get(kw) || 0) + 1);
  };

  for (const p of posts) {
    for (const tag of p.tags || []) bump(tag);
  }

  const trending = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([keyword, count]) => ({ keyword, count }));

  return {
    updatedAt: new Date().toISOString(),
    trending,
    suggestedKeywords: [
      'Antigravity',
      'Claude Code',
      'Codex',
      'Cursor',
      'DeepSeek',
      'MCP',
      'AI Agent',
      'Vibe Coding',
      'PWA',
      '独立开发',
      '踩坑',
      '免费额度',
    ],
    devKeywords: keywordsConfig.devKeywords || [],
    experienceKeywords: keywordsConfig.experienceKeywords || [],
  };
}

async function run() {
  const startedAt = new Date().toISOString();
  console.log(`[AI Dev Hub] Starting real data collection (${DRY_RUN ? 'DRY RUN' : 'WRITE'}) at ${startedAt}`);

  const sourcesConfig = await readJsonSafe(path.join(CONFIG_DIR, 'sources.json'), { sources: [], retentionDays: 30 });
  const keywordsConfig = await readJsonSafe(path.join(CONFIG_DIR, 'keywords.json'), {});
  const categoriesConfig = await readJsonSafe(path.join(CONFIG_DIR, 'categories.json'), {});

  const prevPostsFile = await readJsonSafe(path.join(DATA_DIR, 'posts.json'), { posts: [] });
  const prevProjectsFile = await readJsonSafe(path.join(DATA_DIR, 'projects.json'), { projects: [] });
  const prevStatusFile = await readJsonSafe(path.join(DATA_DIR, 'source-status.json'), { statuses: {} });
  const prevDigestFile = await readJsonSafe(path.join(DATA_DIR, 'daily-digest.json'), { digests: [] });

  const incomingPosts = [];
  const incomingProjects = [];
  const nextStatuses = {};

  for (const source of sourcesConfig.sources || []) {
    const prevStatus = prevStatusFile.statuses?.[source.id] || {};
    const nowIso = new Date().toISOString();

    if (!source.enabled || source.tier === 'C') {
      nextStatuses[source.id] = {
        id: source.id,
        name: source.name,
        enabled: false,
        configuredTier: source.tier,
        effectiveTier: source.tier,
        status: source.tier === 'C' ? 'manual' : 'disabled',
        lastRunAt: nowIso,
        lastSuccessAt: prevStatus.lastSuccessAt || null,
        fetchedRawCount: 0,
        acceptedCount: 0,
        lastError: source.tier === 'C' ? '该平台为 C 类手动访问来源（暂不支持免登录自动同步）' : null,
      };
      continue;
    }

    const communityAdapter = COMMUNITY_ADAPTERS[source.id];
    const projectAdapter = PROJECT_ADAPTERS[source.id];

    if (communityAdapter) {
      try {
        const rawItems = await communityAdapter();
        let acceptedForSource = 0;
        const maxPerSource = sourcesConfig.maxPostsPerSource || 60;

        for (const raw of rawItems) {
          if (acceptedForSource >= maxPerSource) break;
          const classification = classifyPost(raw, keywordsConfig, categoriesConfig);
          if (!classification.accepted) continue;

          incomingPosts.push({
            id: raw.id,
            sourceId: raw.sourceId,
            sourceName: raw.sourceName,
            sourceType: raw.sourceType || 'community',
            title: raw.title,
            author: raw.author ?? null,
            originalUrl: raw.originalUrl,
            summary: raw.summary || '',
            publishedAt: raw.publishedAt,
            fetchedAt: raw.fetchedAt || nowIso,
            updatedAt: raw.updatedAt || nowIso,
            category: classification.category,
            practiceCategories: classification.practiceCategories,
            discussionTopics: classification.discussionTopics,
            tags: classification.tags,
            tools: classification.tools,
            models: classification.models,
            likes: raw.likes ?? null,
            replies: raw.replies ?? null,
            views: raw.views ?? null,
            relevanceScore: classification.relevanceScore,
            popularityScore: null,
          });
          acceptedForSource++;
        }

        console.log(`  [OK]   ${source.id.padEnd(14)} raw=${String(rawItems.length).padStart(3)} accepted=${acceptedForSource}`);
        nextStatuses[source.id] = {
          id: source.id,
          name: source.name,
          enabled: true,
          configuredTier: source.tier,
          effectiveTier: source.tier,
          status: 'ok',
          lastRunAt: nowIso,
          lastSuccessAt: nowIso,
          fetchedRawCount: rawItems.length,
          acceptedCount: acceptedForSource,
          lastError: null,
        };
      } catch (err) {
        const msg = err?.message || '采集失败';
        console.log(`  [FAIL] ${source.id.padEnd(14)} ${msg}`);
        nextStatuses[source.id] = {
          id: source.id,
          name: source.name,
          enabled: true,
          configuredTier: source.tier,
          effectiveTier: 'D',
          status: 'error',
          lastRunAt: nowIso,
          lastSuccessAt: prevStatus.lastSuccessAt || null,
          fetchedRawCount: 0,
          acceptedCount: 0,
          lastError: msg,
        };
      }
    } else if (projectAdapter) {
      try {
        const rawProjects = await projectAdapter();
        incomingProjects.push(...rawProjects);
        console.log(`  [OK]   ${source.id.padEnd(14)} projects=${rawProjects.length}`);
        nextStatuses[source.id] = {
          id: source.id,
          name: source.name,
          enabled: true,
          configuredTier: source.tier,
          effectiveTier: source.tier,
          status: 'ok',
          lastRunAt: nowIso,
          lastSuccessAt: nowIso,
          fetchedRawCount: rawProjects.length,
          acceptedCount: rawProjects.length,
          lastError: null,
        };
      } catch (err) {
        const msg = err?.message || '项目采集失败';
        console.log(`  [FAIL] ${source.id.padEnd(14)} ${msg}`);
        nextStatuses[source.id] = {
          id: source.id,
          name: source.name,
          enabled: true,
          configuredTier: source.tier,
          effectiveTier: 'D',
          status: 'error',
          lastRunAt: nowIso,
          lastSuccessAt: prevStatus.lastSuccessAt || null,
          fetchedRawCount: 0,
          acceptedCount: 0,
          lastError: msg,
        };
      }
    }
  }

  const retentionDays = sourcesConfig.retentionDays || 30;
  const mergedPosts = mergeAndDedupePosts(prevPostsFile.posts || [], incomingPosts, retentionDays);
  const mergedProjects = mergeProjects(prevProjectsFile.projects || [], incomingProjects);

  const succeededSources = Object.values(nextStatuses).filter((s) => s.status === 'ok').length;
  const completedAt = new Date().toISOString();

  // Safety guard: if every single collector failed, preserve previous posts.json & projects.json
  const finalPosts = incomingPosts.length > 0 ? mergedPosts : prevPostsFile.posts || [];
  const finalProjects = incomingProjects.length > 0 ? mergedProjects : prevProjectsFile.projects || [];

  // Shard posts by YYYY-MM so frontend can also inspect monthly shards cleanly
  const shardsByMonth = new Map();
  for (const post of finalPosts) {
    const monthKey = post.publishedAt.slice(0, 7); // YYYY-MM
    const arr = shardsByMonth.get(monthKey) || [];
    arr.push(post);
    shardsByMonth.set(monthKey, arr);
  }

  const shardIndex = [];
  for (const [month, items] of [...shardsByMonth.entries()].sort((a, b) => b[0].localeCompare(a[0]))) {
    const fileName = `posts-${month}.json`;
    await writeJsonIfChanged(path.join(DATA_DIR, fileName), {
      month,
      updatedAt: completedAt,
      count: items.length,
      posts: items,
    });
    shardIndex.push({ month, file: fileName, count: items.length });
  }

  // Enrich tools.json and models.json with real counts from real posts
  const toolsData = {
    updatedAt: completedAt,
    tools: (keywordsConfig.tools || []).map((t) => ({
      ...t,
      postCount: finalPosts.filter((p) => (p.tools || []).includes(t.id)).length,
    })),
  };

  const modelsData = {
    updatedAt: completedAt,
    models: (keywordsConfig.models || []).map((m) => ({
      ...m,
      postCount: finalPosts.filter((p) => (p.models || []).includes(m.id)).length,
    })),
  };

  const digestData = generateDailyDigest(finalPosts, finalProjects, prevDigestFile.digests || [], 30);
  const keywordsData = computeTrendingKeywords(finalPosts, keywordsConfig);

  await writeJsonIfChanged(path.join(DATA_DIR, 'posts.json'), {
    updatedAt: completedAt,
    lastSuccessfulSyncAt: succeededSources > 0 ? completedAt : prevPostsFile.lastSuccessfulSyncAt || null,
    retentionDays,
    totalCount: finalPosts.length,
    posts: finalPosts,
  });

  await writeJsonIfChanged(path.join(DATA_DIR, 'posts-index.json'), {
    updatedAt: completedAt,
    totalCount: finalPosts.length,
    shards: shardIndex,
  });

  await writeJsonIfChanged(path.join(DATA_DIR, 'projects.json'), {
    updatedAt: completedAt,
    totalCount: finalProjects.length,
    projects: finalProjects,
  });

  await writeJsonIfChanged(path.join(DATA_DIR, 'sources.json'), {
    updatedAt: completedAt,
    retentionDays,
    sources: sourcesConfig.sources || [],
  });

  await writeJsonIfChanged(path.join(DATA_DIR, 'source-status.json'), {
    updatedAt: completedAt,
    lastRunAt: completedAt,
    succeededSources,
    totalSources: (sourcesConfig.sources || []).length,
    statuses: nextStatuses,
  });

  await writeJsonIfChanged(path.join(DATA_DIR, 'tools.json'), toolsData);
  await writeJsonIfChanged(path.join(DATA_DIR, 'models.json'), modelsData);
  await writeJsonIfChanged(path.join(DATA_DIR, 'keywords.json'), keywordsData);
  await writeJsonIfChanged(path.join(DATA_DIR, 'daily-digest.json'), digestData);

  console.log(
    `[AI Dev Hub] Done! Posts=${finalPosts.length} (new=${incomingPosts.length}), Projects=${finalProjects.length}, ActiveSources=${succeededSources}`
  );
}

run().catch((err) => {
  console.error('[AI Dev Hub] Fatal collection error:', err);
  process.exitCode = 1;
});
