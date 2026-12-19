import type {
  DailyDigestPayload,
  KeywordsPayload,
  ModelInfo,
  PostsPayload,
  ProjectsPayload,
  SourcesPayload,
  SourceStatusPayload,
  ToolInfo,
} from '@/types';

const DATA_BASE = './data';

async function fetchJson<T>(fileName: string, forceReload = false): Promise<T> {
  const qs = forceReload ? `?t=${Date.now()}` : '';
  const res = await fetch(`${DATA_BASE}/${fileName}${qs}`, {
    cache: forceReload ? 'no-store' : 'default',
  });
  if (!res.ok) {
    throw new Error(`加载数据文件 ${fileName} 失败 (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export interface HubDataset {
  postsPayload: PostsPayload;
  projectsPayload: ProjectsPayload;
  sourcesPayload: SourcesPayload;
  sourceStatusPayload: SourceStatusPayload;
  tools: ToolInfo[];
  models: ModelInfo[];
  keywordsPayload: KeywordsPayload;
  digestPayload: DailyDigestPayload;
}

export async function loadAllHubData(forceReload = false): Promise<HubDataset> {
  const [
    postsPayload,
    projectsPayload,
    sourcesPayload,
    sourceStatusPayload,
    toolsRes,
    modelsRes,
    keywordsPayload,
    digestPayload,
  ] = await Promise.all([
    fetchJson<PostsPayload>('posts.json', forceReload),
    fetchJson<ProjectsPayload>('projects.json', forceReload),
    fetchJson<SourcesPayload>('sources.json', forceReload),
    fetchJson<SourceStatusPayload>('source-status.json', forceReload),
    fetchJson<{ tools: ToolInfo[] }>('tools.json', forceReload),
    fetchJson<{ models: ModelInfo[] }>('models.json', forceReload),
    fetchJson<KeywordsPayload>('keywords.json', forceReload),
    fetchJson<DailyDigestPayload>('daily-digest.json', forceReload),
  ]);

  return {
    postsPayload,
    projectsPayload,
    sourcesPayload,
    sourceStatusPayload,
    tools: toolsRes.tools || [],
    models: modelsRes.models || [],
    keywordsPayload,
    digestPayload,
  };
}
