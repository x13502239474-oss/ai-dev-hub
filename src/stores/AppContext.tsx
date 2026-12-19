import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadAllHubData, type HubDataset } from '@/services/dataApi';
import { DEFAULT_FOLDERS, DEFAULT_PREFERENCES, storage } from '@/services/storage';
import type {
  BookmarkRecord,
  CustomCommunityBookmark,
  ExportBundle,
  FeedTab,
  Post,
  ReadHistoryRecord,
  ReadLaterRecord,
  ThemePreference,
  UserPreferences,
} from '@/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface HomeFilterState {
  tab: FeedTab;
  sourceId: string;
  sortBy: 'recommended' | 'latest' | 'hot';
  page: number;
}

interface AppContextValue {
  dataset: HubDataset | null;
  allPosts: Post[];
  visiblePosts: Post[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  isOffline: boolean;
  refreshData: () => Promise<void>;

  prefs: UserPreferences;
  updatePrefs: (patch: Partial<UserPreferences>) => void;
  setTheme: (theme: ThemePreference) => void;
  toggleFollow: (
    field: 'followedTools' | 'followedModels' | 'followedKeywords' | 'followedSources',
    value: string
  ) => void;
  addBlockItem: (
    field: 'blockedSources' | 'blockedKeywords' | 'blockedAuthors',
    value: string
  ) => void;
  removeBlockItem: (
    field: 'blockedSources' | 'blockedKeywords' | 'blockedAuthors',
    value: string
  ) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  addCustomFolder: (folder: string) => void;
  allFolders: string[];
  addCustomCommunity: (item: Omit<CustomCommunityBookmark, 'id' | 'addedAt'>) => void;
  removeCustomCommunity: (id: string) => void;

  bookmarks: BookmarkRecord[];
  readLater: ReadLaterRecord[];
  history: ReadHistoryRecord[];
  readIdSet: Set<string>;
  bookmarkIdSet: Set<string>;
  readLaterIdSet: Set<string>;

  toggleBookmark: (post: Post, folder?: string, note?: string) => Promise<void>;
  updateBookmarkMeta: (id: string, folder: string, note: string) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  saveManualExternalPost: (input: {
    originalUrl: string;
    title: string;
    sourceName: string;
    folder: string;
    tags: string[];
    note: string;
  }) => Promise<BookmarkRecord>;

  toggleReadLater: (post: Post) => Promise<void>;
  removeReadLater: (id: string) => Promise<void>;
  markAsRead: (post: Pick<Post, 'id' | 'title' | 'sourceId' | 'sourceName' | 'originalUrl'>) => Promise<void>;
  removeHistoryItem: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;

  exportPersonalData: () => Promise<ExportBundle>;
  importPersonalData: (bundle: ExportBundle) => Promise<void>;
  clearAllPersonalData: () => Promise<void>;

  // Navigation & scroll memory
  homeFilter: HomeFilterState;
  setHomeFilter: React.Dispatch<React.SetStateAction<HomeFilterState>>;
  saveScrollPosition: (key: string, y: number) => void;
  getScrollPosition: (key: string) => number;

  // PWA state
  canInstallPwa: boolean;
  isStandalonePwa: boolean;
  isIosDevice: boolean;
  triggerInstallPwa: () => Promise<boolean>;
  swUpdateAvailable: boolean;
  applySwUpdate: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const MARKETING_RE = /(卖课|限时特惠|加微领取|免费领资料|软文|抽奖送|转发抽|优惠券)/i;
const JOB_RE = /(招聘|急聘|内推|猎头|岗位职责|薪资面议|招前端|招后端|招全栈)/i;

function applyThemeToDom(theme: ThemePreference) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldDark);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<HubDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const [prefs, setPrefs] = useState<UserPreferences>(() => storage.loadPreferences());
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [readLater, setReadLater] = useState<ReadLaterRecord[]>([]);
  const [history, setHistory] = useState<ReadHistoryRecord[]>([]);

  const [homeFilter, setHomeFilter] = useState<HomeFilterState>(() => ({
    tab: prefs.defaultTab || 'recommended',
    sourceId: 'all',
    sortBy: prefs.defaultSort || 'recommended',
    page: 1,
  }));

  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const deferredInstallRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);

  const isStandalonePwa = useMemo(() => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  }, []);

  const isIosDevice = useMemo(() => {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }, []);

  const fetchDataset = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await loadAllHubData(force);
      setDataset(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '数据加载失败，请检查网络或稍后重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load initial dataset + IndexedDB personal records
  useEffect(() => {
    void fetchDataset(false);
    Promise.all([storage.getBookmarks(), storage.getReadLater(), storage.getHistory()]).then(
      ([bm, rl, hist]) => {
        setBookmarks(bm);
        setReadLater(rl);
        setHistory(hist);
      }
    );
  }, [fetchDataset]);

  // Apply theme & watch system changes
  useEffect(() => {
    applyThemeToDom(prefs.theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (prefs.theme === 'system') applyThemeToDom('system');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [prefs.theme]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      void fetchDataset(true);
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [fetchDataset]);

  // PWA install prompt & Service Worker registration
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredInstallRef.current = e as BeforeInstallPromptEvent;
      setCanInstallPwa(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          if (reg.waiting) {
            waitingWorkerRef.current = reg.waiting;
            setSwUpdateAvailable(true);
          }
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorkerRef.current = newWorker;
                setSwUpdateAvailable(true);
              }
            });
          });
        })
        .catch(() => {
          // SW registration may be skipped in restricted local file views
        });

      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!reloaded) {
          reloaded = true;
          window.location.reload();
        }
      });
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      storage.savePreferences(next);
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: ThemePreference) => {
      updatePrefs({ theme });
    },
    [updatePrefs]
  );

  const toggleFollow = useCallback(
    (
      field: 'followedTools' | 'followedModels' | 'followedKeywords' | 'followedSources',
      value: string
    ) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      setPrefs((prev) => {
        const list = prev[field];
        const exists = list.includes(trimmed);
        const nextList = exists ? list.filter((x) => x !== trimmed) : [...list, trimmed];
        const next = { ...prev, [field]: nextList };
        storage.savePreferences(next);
        return next;
      });
    },
    []
  );

  const addBlockItem = useCallback(
    (field: 'blockedSources' | 'blockedKeywords' | 'blockedAuthors', value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      setPrefs((prev) => {
        if (prev[field].includes(trimmed)) return prev;
        const next = { ...prev, [field]: [...prev[field], trimmed] };
        storage.savePreferences(next);
        return next;
      });
    },
    []
  );

  const removeBlockItem = useCallback(
    (field: 'blockedSources' | 'blockedKeywords' | 'blockedAuthors', value: string) => {
      setPrefs((prev) => {
        const next = { ...prev, [field]: prev[field].filter((x) => x !== value) };
        storage.savePreferences(next);
        return next;
      });
    },
    []
  );

  const addRecentSearch = useCallback((query: string) => {
    const q = query.trim();
    if (!q) return;
    setPrefs((prev) => {
      const nextSearches = [q, ...prev.recentSearches.filter((x) => x !== q)].slice(0, 12);
      const next = { ...prev, recentSearches: nextSearches };
      storage.savePreferences(next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    updatePrefs({ recentSearches: [] });
  }, [updatePrefs]);

  const addCustomFolder = useCallback((folder: string) => {
    const f = folder.trim();
    if (!f) return;
    setPrefs((prev) => {
      if (DEFAULT_FOLDERS.includes(f) || prev.customFolders.includes(f)) return prev;
      const next = { ...prev, customFolders: [...prev.customFolders, f] };
      storage.savePreferences(next);
      return next;
    });
  }, []);

  const allFolders = useMemo(
    () => [...DEFAULT_FOLDERS, ...prefs.customFolders.filter((f) => !DEFAULT_FOLDERS.includes(f))],
    [prefs.customFolders]
  );

  const addCustomCommunity = useCallback(
    (item: Omit<CustomCommunityBookmark, 'id' | 'addedAt'>) => {
      const record: CustomCommunityBookmark = {
        ...item,
        id: `custom_${Date.now()}`,
        addedAt: new Date().toISOString(),
      };
      setPrefs((prev) => {
        const next = { ...prev, customCommunities: [record, ...prev.customCommunities] };
        storage.savePreferences(next);
        return next;
      });
    },
    []
  );

  const removeCustomCommunity = useCallback((id: string) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        customCommunities: prev.customCommunities.filter((c) => c.id !== id),
      };
      storage.savePreferences(next);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback(
    async (post: Post, folder = 'AI 编程工具', note = '') => {
      const exists = bookmarks.some((b) => b.id === post.id);
      if (exists) {
        await storage.removeBookmark(post.id);
        setBookmarks((prev) => prev.filter((b) => b.id !== post.id));
      } else {
        const rec: BookmarkRecord = {
          id: post.id,
          title: post.title,
          sourceId: post.sourceId,
          sourceName: post.sourceName,
          author: post.author,
          originalUrl: post.originalUrl,
          summary: post.summary,
          publishedAt: post.publishedAt,
          tags: post.tags,
          folder,
          note,
          savedAt: new Date().toISOString(),
          isManual: false,
        };
        await storage.saveBookmark(rec);
        setBookmarks((prev) => [rec, ...prev.filter((b) => b.id !== rec.id)]);
      }
    },
    [bookmarks]
  );

  const updateBookmarkMeta = useCallback(async (id: string, folder: string, note: string) => {
    setBookmarks((prev) => {
      const target = prev.find((b) => b.id === id);
      if (!target) return prev;
      const updated = { ...target, folder, note };
      void storage.saveBookmark(updated);
      return prev.map((b) => (b.id === id ? updated : b));
    });
  }, []);

  const removeBookmark = useCallback(async (id: string) => {
    await storage.removeBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const saveManualExternalPost = useCallback(
    async (input: {
      originalUrl: string;
      title: string;
      sourceName: string;
      folder: string;
      tags: string[];
      note: string;
    }) => {
      const now = new Date().toISOString();
      const rec: BookmarkRecord = {
        id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: input.title.trim(),
        sourceId: 'manual',
        sourceName: input.sourceName.trim() || '外部社区',
        author: null,
        originalUrl: input.originalUrl.trim(),
        summary: input.note.trim() || '用户手动保存的外部社区帖子链接',
        publishedAt: now,
        tags: input.tags,
        folder: input.folder || '值得研究',
        note: input.note.trim(),
        savedAt: now,
        isManual: true,
      };
      await storage.saveBookmark(rec);
      setBookmarks((prev) => [rec, ...prev]);
      return rec;
    },
    []
  );

  const toggleReadLater = useCallback(
    async (post: Post) => {
      const exists = readLater.some((r) => r.id === post.id);
      if (exists) {
        await storage.removeReadLater(post.id);
        setReadLater((prev) => prev.filter((r) => r.id !== post.id));
      } else {
        const rec: ReadLaterRecord = {
          id: post.id,
          title: post.title,
          sourceId: post.sourceId,
          sourceName: post.sourceName,
          originalUrl: post.originalUrl,
          summary: post.summary,
          publishedAt: post.publishedAt,
          addedAt: new Date().toISOString(),
        };
        await storage.saveReadLater(rec);
        setReadLater((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
      }
    },
    [readLater]
  );

  const removeReadLater = useCallback(async (id: string) => {
    await storage.removeReadLater(id);
    setReadLater((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const markAsRead = useCallback(
    async (post: Pick<Post, 'id' | 'title' | 'sourceId' | 'sourceName' | 'originalUrl'>) => {
      const rec: ReadHistoryRecord = {
        id: post.id,
        title: post.title,
        sourceId: post.sourceId,
        sourceName: post.sourceName,
        originalUrl: post.originalUrl,
        readAt: new Date().toISOString(),
      };
      await storage.saveHistory(rec);
      setHistory((prev) => [rec, ...prev.filter((h) => h.id !== rec.id)].slice(0, 300));
    },
    []
  );

  const removeHistoryItem = useCallback(async (id: string) => {
    await storage.removeHistory(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await storage.clearHistory();
    setHistory([]);
  }, []);

  const exportPersonalData = useCallback(async () => {
    return storage.exportBundle(prefs);
  }, [prefs]);

  const importPersonalData = useCallback(async (bundle: ExportBundle) => {
    const mergedPrefs = await storage.importBundle(bundle);
    setPrefs(mergedPrefs);
    const [bm, rl, hist] = await Promise.all([
      storage.getBookmarks(),
      storage.getReadLater(),
      storage.getHistory(),
    ]);
    setBookmarks(bm);
    setReadLater(rl);
    setHistory(hist);
  }, []);

  const clearAllPersonalData = useCallback(async () => {
    await storage.clearAllPersonalData();
    setPrefs({ ...DEFAULT_PREFERENCES });
    setBookmarks([]);
    setReadLater([]);
    setHistory([]);
  }, []);

  const allPosts = useMemo(() => dataset?.postsPayload.posts || [], [dataset]);

  const visiblePosts = useMemo(() => {
    const blockedSources = new Set(prefs.blockedSources);
    const blockedKeywords = prefs.blockedKeywords.map((k) => k.toLowerCase());
    const blockedAuthors = prefs.blockedAuthors.map((a) => a.toLowerCase());

    return allPosts.filter((post) => {
      if (blockedSources.has(post.sourceId)) return false;
      const authorLower = (post.author || '').toLowerCase();
      if (authorLower && blockedAuthors.some((a) => authorLower.includes(a))) return false;
      const combined = `${post.title} ${post.summary} ${post.tags.join(' ')}`.toLowerCase();
      if (blockedKeywords.some((k) => k && combined.includes(k))) return false;
      if (prefs.filterMarketing && MARKETING_RE.test(combined)) return false;
      if (prefs.filterJobs && JOB_RE.test(post.title)) return false;
      return true;
    });
  }, [allPosts, prefs]);

  const readIdSet = useMemo(() => new Set(history.map((h) => h.id)), [history]);
  const bookmarkIdSet = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);
  const readLaterIdSet = useMemo(() => new Set(readLater.map((r) => r.id)), [readLater]);

  const saveScrollPosition = useCallback((key: string, y: number) => {
    scrollPositionsRef.current.set(key, y);
  }, []);

  const getScrollPosition = useCallback((key: string) => {
    return scrollPositionsRef.current.get(key) || 0;
  }, []);

  const triggerInstallPwa = useCallback(async () => {
    const promptEvent = deferredInstallRef.current;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredInstallRef.current = null;
    setCanInstallPwa(false);
    return choice.outcome === 'accepted';
  }, []);

  const applySwUpdate = useCallback(() => {
    if (waitingWorkerRef.current) {
      waitingWorkerRef.current.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }, []);

  const value: AppContextValue = {
    dataset,
    allPosts,
    visiblePosts,
    loading,
    refreshing,
    error,
    isOffline,
    refreshData: () => fetchDataset(true),
    prefs,
    updatePrefs,
    setTheme,
    toggleFollow,
    addBlockItem,
    removeBlockItem,
    addRecentSearch,
    clearRecentSearches,
    addCustomFolder,
    allFolders,
    addCustomCommunity,
    removeCustomCommunity,
    bookmarks,
    readLater,
    history,
    readIdSet,
    bookmarkIdSet,
    readLaterIdSet,
    toggleBookmark,
    updateBookmarkMeta,
    removeBookmark,
    saveManualExternalPost,
    toggleReadLater,
    removeReadLater,
    markAsRead,
    removeHistoryItem,
    clearHistory,
    exportPersonalData,
    importPersonalData,
    clearAllPersonalData,
    homeFilter,
    setHomeFilter,
    saveScrollPosition,
    getScrollPosition,
    canInstallPwa,
    isStandalonePwa,
    isIosDevice,
    triggerInstallPwa,
    swUpdateAvailable,
    applySwUpdate,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
