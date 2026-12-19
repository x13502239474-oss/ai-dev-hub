import type {
  BookmarkRecord,
  ExportBundle,
  ReadHistoryRecord,
  ReadLaterRecord,
  UserPreferences,
} from '@/types';

const DB_NAME = 'ai-dev-hub-db';
const DB_VERSION = 1;
const PREFS_KEY = 'ai-dev-hub-prefs-v1';
const THEME_KEY = 'ai-dev-hub-theme';

export const DEFAULT_FOLDERS = [
  'AI 编程工具',
  '开发技巧',
  '项目实战',
  '问题解决',
  '开源项目',
  '值得研究',
  '其他',
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  defaultTab: 'recommended',
  defaultSort: 'recommended',
  pageSize: 20,
  followedTools: ['claude-code', 'codex', 'antigravity', 'cursor'],
  followedModels: ['claude', 'gpt', 'gemini', 'deepseek'],
  followedKeywords: ['AI 编程', 'MCP', 'AI Agent', 'PWA', '独立开发'],
  followedSources: ['juejin', 'v2ex', 'linuxdo', 'eleduck'],
  blockedSources: [],
  blockedKeywords: [],
  blockedAuthors: [],
  filterMarketing: true,
  filterJobs: true,
  customFolders: [],
  recentSearches: [],
  customCommunities: [],
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('bookmarks')) {
        db.createObjectStore('bookmarks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('readLater')) {
        db.createObjectStore('readLater', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result || []) as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`ai-dev-hub-${storeName}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  }
}

async function putInStore<T extends { id: string }>(storeName: string, record: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await getAllFromStore<T>(storeName);
    const next = [record, ...existing.filter((x) => x.id !== record.id)];
    localStorage.setItem(`ai-dev-hub-${storeName}`, JSON.stringify(next));
  }
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await getAllFromStore<{ id: string }>(storeName);
    localStorage.setItem(
      `ai-dev-hub-${storeName}`,
      JSON.stringify(existing.filter((x) => x.id !== id))
    );
  }
}

async function clearStore(storeName: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(`ai-dev-hub-${storeName}`);
  }
}

export const storage = {
  loadPreferences(): UserPreferences {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { ...DEFAULT_PREFERENCES };
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  },

  savePreferences(prefs: UserPreferences): void {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    localStorage.setItem(THEME_KEY, prefs.theme);
  },

  async getBookmarks(): Promise<BookmarkRecord[]> {
    const items = await getAllFromStore<BookmarkRecord>('bookmarks');
    return items.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  },

  async saveBookmark(record: BookmarkRecord): Promise<void> {
    await putInStore('bookmarks', record);
  },

  async removeBookmark(id: string): Promise<void> {
    await deleteFromStore('bookmarks', id);
  },

  async getReadLater(): Promise<ReadLaterRecord[]> {
    const items = await getAllFromStore<ReadLaterRecord>('readLater');
    return items.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  },

  async saveReadLater(record: ReadLaterRecord): Promise<void> {
    await putInStore('readLater', record);
  },

  async removeReadLater(id: string): Promise<void> {
    await deleteFromStore('readLater', id);
  },

  async getHistory(): Promise<ReadHistoryRecord[]> {
    const items = await getAllFromStore<ReadHistoryRecord>('history');
    return items.sort((a, b) => b.readAt.localeCompare(a.readAt));
  },

  async saveHistory(record: ReadHistoryRecord): Promise<void> {
    await putInStore('history', record);
  },

  async removeHistory(id: string): Promise<void> {
    await deleteFromStore('history', id);
  },

  async clearHistory(): Promise<void> {
    await clearStore('history');
  },

  async clearAllPersonalData(): Promise<void> {
    await Promise.all([clearStore('bookmarks'), clearStore('readLater'), clearStore('history')]);
    localStorage.removeItem(PREFS_KEY);
  },

  async exportBundle(prefs: UserPreferences): Promise<ExportBundle> {
    const [bookmarks, readLater, history] = await Promise.all([
      this.getBookmarks(),
      this.getReadLater(),
      this.getHistory(),
    ]);
    return {
      app: 'AI Dev Hub',
      version: 1,
      exportedAt: new Date().toISOString(),
      preferences: prefs,
      bookmarks,
      readLater,
      history,
    };
  },

  async importBundle(bundle: ExportBundle): Promise<UserPreferences> {
    if (!bundle || bundle.app !== 'AI Dev Hub') {
      throw new Error('导入文件格式不正确：不是有效的 AI Dev Hub 备份文件');
    }
    const mergedPrefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(bundle.preferences || {}),
    };
    this.savePreferences(mergedPrefs);

    if (Array.isArray(bundle.bookmarks)) {
      for (const b of bundle.bookmarks) {
        if (b?.id && b?.title && b?.originalUrl) {
          await this.saveBookmark(b);
        }
      }
    }
    if (Array.isArray(bundle.readLater)) {
      for (const r of bundle.readLater) {
        if (r?.id && r?.title && r?.originalUrl) {
          await this.saveReadLater(r);
        }
      }
    }
    if (Array.isArray(bundle.history)) {
      for (const h of bundle.history) {
        if (h?.id && h?.title && h?.originalUrl) {
          await this.saveHistory(h);
        }
      }
    }
    return mergedPrefs;
  },
};
