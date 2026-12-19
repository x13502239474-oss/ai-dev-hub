import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  Cpu,
  Download,
  Flame,
  FolderGit2,
  Heart,
  Home,
  Info,
  Layers,
  Moon,
  Newspaper,
  PlusCircle,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  User,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '@/stores/AppContext';
import { formatRelativeTime, isDataStale } from '@/utils/format';
import { RightSidebar } from './RightSidebar';
import { ManualSaveModal } from './ManualSaveModal';

interface LayoutProps {
  children: React.ReactNode;
  showRightRail?: boolean;
  onOpenMobileFilter?: () => void;
}

const DESKTOP_PRIMARY_NAV = [
  { to: '/', label: '首页信息流', icon: Home, end: true },
  { to: '/latest', label: '最新帖子', icon: Clock },
  { to: '/hot', label: '热门讨论', icon: Flame },
  { to: '/featured', label: '精选内容', icon: Sparkles },
  { to: '/following', label: '关注动态', icon: Heart },
];

const DESKTOP_TOPIC_NAV = [
  { to: '/tools', label: 'AI 编程工具', icon: Wrench },
  { to: '/models', label: '大模型专区', icon: Cpu },
  { to: '/practice', label: '开发实战', icon: Layers },
  { to: '/projects', label: '开源项目', icon: FolderGit2 },
  { to: '/digest', label: '每日简报', icon: Newspaper },
  { to: '/communities', label: '社区平台', icon: Compass },
];

const DESKTOP_PERSONAL_NAV = [
  { to: '/bookmarks', label: '收藏夹', icon: Bookmark },
  { to: '/read-later', label: '稍后阅读', icon: BookOpen },
  { to: '/history', label: '阅读历史', icon: Clock },
  { to: '/follows', label: '关注与屏蔽', icon: SlidersHorizontal },
  { to: '/sources-status', label: '数据源状态', icon: Activity },
  { to: '/settings', label: '设置', icon: Settings },
  { to: '/about', label: '关于与说明', icon: Info },
];

export const Layout: React.FC<LayoutProps> = ({
  children,
  showRightRail = true,
  onOpenMobileFilter,
}) => {
  const {
    dataset,
    isOffline,
    refreshing,
    refreshData,
    prefs,
    setTheme,
    canInstallPwa,
    triggerInstallPwa,
    swUpdateAvailable,
    applySwUpdate,
    bookmarks,
  } = useApp();

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [dismissInstall, setDismissInstall] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const lastSync = dataset?.postsPayload.lastSuccessfulSyncAt || dataset?.postsPayload.updatedAt;
  const stale = lastSync ? isDataStale(lastSync, 12) : false;

  const isDark =
    prefs.theme === 'dark' ||
    (prefs.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/search');
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
    }`;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Header with iPhone Notch / Dynamic Island safe-area support */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 pt-safe">
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-2 px-safe lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sky-400 dark:bg-blue-600 dark:text-white">
                <Terminal className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  AI Dev Hub
                </div>
                <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400">
                  AI 开发者社区
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop search bar */}
          <form onSubmit={handleQuickSearch} className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜索 Claude Code、Codex、Antigravity、MCP、踩坑…"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-blue-400"
              />
            </div>
          </form>

          {/* Header actions */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Mobile search button */}
            <Link
              to="/search"
              aria-label="搜索"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Search className="h-5 w-5" />
            </Link>

            {/* Mobile filter button */}
            {onOpenMobileFilter && (
              <button
                type="button"
                onClick={onOpenMobileFilter}
                aria-label="筛选"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <SlidersHorizontal className="h-5 w-5" />
              </button>
            )}

            {/* Save external post button */}
            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              title="手动保存外部社区帖子链接（如小黑盒、贴吧、知乎）"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-500"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>存外链</span>
            </button>

            {/* Reload published static dataset */}
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={refreshing || isOffline}
              title={
                lastSync
                  ? `重新加载已发布的数据快照（最近同步：${formatRelativeTime(lastSync)}）`
                  : '重新加载网站数据'
              }
              className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            {/* Theme switcher */}
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label="切换深色或浅色主题"
              className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Status banners (compact, utilitarian only) */}
      {isOffline && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-200">
          <div className="mx-auto flex max-w-[1380px] items-center gap-2">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>当前处于离线模式，正在展示已缓存的社区帖子与本地收藏。恢复网络后将自动刷新最新数据。</span>
          </div>
        </div>
      )}

      {!isOffline && stale && lastSync && (
        <div className="border-b border-slate-200 bg-slate-100 px-4 py-1.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2">
            <span>提示：当前静态数据快照更新于 {formatRelativeTime(lastSync)}，定时采集任务可能尚未触发新一轮同步。</span>
            <Link to="/sources-status" className="shrink-0 font-medium text-blue-600 hover:underline dark:text-blue-400">
              查看数据源状态
            </Link>
          </div>
        </div>
      )}

      {swUpdateAvailable && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/70 dark:text-blue-200">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2">
            <span>发现 AI Dev Hub 新版本，点击即可加载最新界面与缓存。</span>
            <button
              type="button"
              onClick={applySwUpdate}
              className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
            >
              立即更新
            </button>
          </div>
        </div>
      )}

      {canInstallPwa && !dismissInstall && (
        <div className="border-b border-slate-200 bg-white px-4 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Download className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>可将 AI Dev Hub 安装为独立桌面/手机应用，支持离线阅读。</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void triggerInstallPwa()}
                className="rounded bg-blue-600 px-2.5 py-1 font-medium text-white hover:bg-blue-700"
              >
                安装应用
              </button>
              <button
                type="button"
                onClick={() => setDismissInstall(true)}
                aria-label="关闭安装提示"
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main 3-column responsive container */}
      <div className="mx-auto flex max-w-[1380px] gap-6 px-safe lg:px-6 pt-4 pb-mobile-nav">
        {/* Left Navigation Sidebar (Desktop) */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-[4.5rem] max-h-[calc(100dvh-5.5rem)] overflow-y-auto pr-1 space-y-5">
            <nav className="space-y-0.5" aria-label="信息流导航">
              {DESKTOP_PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div>
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                专题与发现
              </div>
              <nav className="space-y-0.5" aria-label="专题导航">
                {DESKTOP_TOPIC_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} className={navLinkClass}>
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div>
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                个人与系统
              </div>
              <nav className="space-y-0.5" aria-label="个人导航">
                {DESKTOP_PERSONAL_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} className={navLinkClass}>
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.to === '/bookmarks' && bookmarks.length > 0 && (
                        <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {bookmarks.length}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>
        </aside>

        {/* Center Main Content */}
        <main className="min-w-0 flex-1">{children}</main>

        {/* Right Sidebar (Desktop XL) */}
        {showRightRail && (
          <aside className="hidden xl:block w-76 shrink-0">
            <div className="sticky top-[4.5rem] max-h-[calc(100dvh-5.5rem)] overflow-y-auto space-y-4">
              <RightSidebar onOpenManualSave={() => setManualModalOpen(true)} />
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar (5 tabs, iPhone Home Indicator safe-area) */}
      <nav
        aria-label="移动端底部导航"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95 pb-safe"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {[
            { to: '/', label: '首页', icon: Home, match: (p: string) => p === '/' || p === '/latest' || p === '/hot' || p === '/featured' || p === '/following' },
            { to: '/communities', label: '发现', icon: Compass, match: (p: string) => p.startsWith('/communities') || p.startsWith('/practice') || p.startsWith('/projects') || p.startsWith('/digest') || p.startsWith('/models') },
            { to: '/tools', label: '工具', icon: Wrench, match: (p: string) => p.startsWith('/tools') },
            { to: '/bookmarks', label: '收藏', icon: Bookmark, match: (p: string) => p.startsWith('/bookmarks') || p.startsWith('/read-later') || p.startsWith('/history') },
            { to: '/me', label: '我的', icon: User, match: (p: string) => p.startsWith('/me') || p.startsWith('/settings') || p.startsWith('/follows') || p.startsWith('/sources-status') || p.startsWith('/about') },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(location.pathname);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ManualSaveModal open={manualModalOpen} onClose={() => setManualModalOpen(false)} />
    </div>
  );
};
