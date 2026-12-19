export type SourceTier = 'A' | 'B' | 'C' | 'D';

export interface Post {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceType: 'community' | 'manual';
  title: string;
  author: string | null;
  originalUrl: string;
  summary: string;
  publishedAt: string;
  fetchedAt: string;
  updatedAt: string;
  category: string;
  practiceCategories?: string[];
  discussionTopics?: string[];
  tags: string[];
  tools: string[];
  models: string[];
  likes: number | null;
  replies: number | null;
  views: number | null;
  relevanceScore: number;
  popularityScore: number | null;
}

export interface PostsPayload {
  updatedAt: string;
  lastSuccessfulSyncAt: string | null;
  retentionDays: number;
  totalCount: number;
  posts: Post[];
}

export interface ProjectItem {
  id: string;
  sourceId: string;
  sourceName: string;
  itemType: 'repository' | 'release';
  name: string;
  description: string;
  url: string;
  language: string | null;
  stars: number | null;
  updatedAt: string | null;
  latestVersion: string | null;
  releaseUrl?: string | null;
  releasedAt?: string | null;
  category: string;
  topics?: string[];
}

export interface ProjectsPayload {
  updatedAt: string;
  totalCount: number;
  projects: ProjectItem[];
}

export interface SourceQuickLink {
  label: string;
  url: string;
}

export interface SourceConfig {
  id: string;
  name: string;
  shortName: string;
  url: string;
  aiUrl: string;
  searchUrlTemplate: string;
  description: string;
  contentType: 'community' | 'opensource';
  tier: SourceTier;
  method: string;
  enabled: boolean;
  color: string;
  notes: string;
  quickLinks?: SourceQuickLink[];
}

export interface SourcesPayload {
  updatedAt: string;
  retentionDays: number;
  sources: SourceConfig[];
}

export interface SourceRuntimeStatus {
  id: string;
  name: string;
  enabled: boolean;
  configuredTier: SourceTier;
  effectiveTier: SourceTier;
  status: 'ok' | 'error' | 'manual' | 'disabled';
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  fetchedRawCount: number;
  acceptedCount: number;
  lastError: string | null;
}

export interface SourceStatusPayload {
  updatedAt: string;
  lastRunAt: string | null;
  succeededSources: number;
  totalSources: number;
  statuses: Record<string, SourceRuntimeStatus>;
}

export interface ToolInfo {
  id: string;
  name: string;
  shortName: string;
  website: string;
  description: string;
  aliases: string[];
  postCount: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  aliases: string[];
  postCount: number;
}

export interface KeywordsPayload {
  updatedAt: string;
  trending: { keyword: string; count: number }[];
  suggestedKeywords: string[];
  devKeywords: string[];
  experienceKeywords: string[];
}

export interface DigestPostRef {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  author: string | null;
  summary: string;
  originalUrl: string;
  publishedAt: string;
  likes: number | null;
  replies: number | null;
  views: number | null;
  tags: string[];
}

export interface DigestProjectRef {
  id: string;
  name: string;
  description: string;
  url: string;
  language: string | null;
  stars: number | null;
  latestVersion: string | null;
  category: string;
}

export interface DailyDigestEntry {
  date: string;
  generatedAt: string;
  windowLabel: string;
  insufficientData: boolean;
  notice: string;
  stats: {
    totalPostsEvaluated: number;
    recent48hCount: number;
    sourcesCount: number;
    projectsCount: number;
  };
  sections: {
    hotDiscussions: DigestPostRef[];
    toolUpdates: DigestPostRef[];
    modelDiscussions: DigestPostRef[];
    devPractices: DigestPostRef[];
    openSourceProjects: DigestProjectRef[];
    worthReading: DigestPostRef[];
  };
}

export interface DailyDigestPayload {
  updatedAt: string;
  latestDate: string;
  digests: DailyDigestEntry[];
}

export interface BookmarkRecord {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  author: string | null;
  originalUrl: string;
  summary: string;
  publishedAt: string;
  tags: string[];
  folder: string;
  note: string;
  savedAt: string;
  isManual: boolean;
}

export interface ReadLaterRecord {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  originalUrl: string;
  summary: string;
  publishedAt: string;
  addedAt: string;
}

export interface ReadHistoryRecord {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  originalUrl: string;
  readAt: string;
}

export interface CustomCommunityBookmark {
  id: string;
  name: string;
  url: string;
  rssUrl?: string;
  description?: string;
  addedAt: string;
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type FeedTab = 'recommended' | 'latest' | 'hot' | 'featured' | 'following';

export interface UserPreferences {
  theme: ThemePreference;
  defaultTab: FeedTab;
  defaultSort: 'recommended' | 'latest' | 'hot';
  pageSize: number;
  followedTools: string[];
  followedModels: string[];
  followedKeywords: string[];
  followedSources: string[];
  blockedSources: string[];
  blockedKeywords: string[];
  blockedAuthors: string[];
  filterMarketing: boolean;
  filterJobs: boolean;
  customFolders: string[];
  recentSearches: string[];
  customCommunities: CustomCommunityBookmark[];
}

export interface ExportBundle {
  app: 'AI Dev Hub';
  version: 1;
  exportedAt: string;
  preferences: UserPreferences;
  bookmarks: BookmarkRecord[];
  readLater: ReadLaterRecord[];
  history: ReadHistoryRecord[];
}
