import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Download,
  Monitor,
  Moon,
  RefreshCw,
  Settings,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import type { ExportBundle, FeedTab, ThemePreference } from '@/types';
import { formatLocalDateTime } from '@/utils/format';

export const SettingsPage: React.FC = () => {
  const {
    dataset,
    prefs,
    updatePrefs,
    setTheme,
    bookmarks,
    readLater,
    history,
    exportPersonalData,
    importPersonalData,
    clearHistory,
    clearAllPersonalData,
    canInstallPwa,
    isStandalonePwa,
    isIosDevice,
    triggerInstallPwa,
    refreshData,
    refreshing,
  } = useApp();

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [feedback, setFeedback] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const bundle = await exportPersonalData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-dev-hub-personal-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('已导出个人数据备份 JSON。');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ExportBundle;
      await importPersonalData(parsed);
      setFeedback('已成功导入个人数据备份。');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : '导入失败，请检查文件格式。');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearSwCache = async () => {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    setFeedback('已清理本地离线缓存，正在重新加载最新静态数据…');
    await refreshData();
  };

  return (
    <Layout>
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">应用设置</h1>
          </div>
          {feedback && (
            <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {feedback}
            </div>
          )}
        </div>

        {/* Appearance */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-sm font-bold">外观主题</h2>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light', label: '浅色模式', icon: Sun },
              { id: 'dark', label: '深色模式', icon: Moon },
              { id: 'system', label: '跟随系统', icon: Monitor },
            ].map((item) => {
              const Icon = item.icon;
              const active = prefs.theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id as ThemePreference)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium ${
                    active
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Feed preferences */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold">信息流与阅读偏好</h2>

          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 dark:text-slate-300">默认首页分类</span>
            <select
              value={prefs.defaultTab}
              onChange={(e) => updatePrefs({ defaultTab: e.target.value as FeedTab })}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="recommended">推荐</option>
              <option value="latest">最新</option>
              <option value="hot">热门</option>
              <option value="featured">精选</option>
              <option value="following">关注</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 dark:text-slate-300">默认排序方式</span>
            <select
              value={prefs.defaultSort}
              onChange={(e) =>
                updatePrefs({ defaultSort: e.target.value as 'recommended' | 'latest' | 'hot' })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="recommended">综合推荐</option>
              <option value="latest">发布时间倒序</option>
              <option value="hot">真实互动热度</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 dark:text-slate-300">每页加载帖子数量</span>
            <select
              value={prefs.pageSize}
              onChange={(e) => updatePrefs({ pageSize: Number(e.target.value) })}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value={15}>15 条 / 页</option>
              <option value={20}>20 条 / 页</option>
              <option value={30}>30 条 / 页</option>
              <option value={50}>50 条 / 页</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <Link to="/follows" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              管理关注与屏蔽关键词 →
            </Link>
            <Link to="/bookmarks" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              管理收藏夹 →
            </Link>
            <Link to="/sources-status" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              查看数据源状态 →
            </Link>
          </div>
        </section>

        {/* PWA Installation Guide */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <Smartphone className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>PWA 安装与离线阅读</span>
            </h2>
            {isStandalonePwa && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                已以独立 App 模式运行
              </span>
            )}
          </div>

          {canInstallPwa && (
            <button
              type="button"
              onClick={() => void triggerInstallPwa()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              立即安装到本设备
            </button>
          )}

          <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                iPhone / iPad（Safari）{isIosDevice ? ' · 当前设备' : ''}
              </div>
              <p className="mt-0.5">
                使用 Safari 打开本站 → 点击底部「分享」图标（方框带向上箭头）→ 向下滑动点击「添加到主屏幕」→ 点击右上角「添加」即可获得原生全屏体验。
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="font-semibold text-slate-800 dark:text-slate-200">Android（Chrome / Edge）</div>
              <p className="mt-0.5">
                点击浏览器右上角菜单 → 选择「安装应用」或「添加到主屏幕」。
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="font-semibold text-slate-800 dark:text-slate-200">Windows / macOS（Chrome / Edge）</div>
              <p className="mt-0.5">
                点击地址栏右侧的「安装应用」图标，即可创建独立桌面窗口并固定到任务栏。
              </p>
            </div>
          </div>
        </section>

        {/* Data Sync & Personal Data Management */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold">数据更新与本地备份</h2>
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
            <div>静态快照更新时间：{formatLocalDateTime(dataset?.postsPayload.updatedAt)}</div>
            <div>
              本地个人数据：{bookmarks.length} 条收藏 · {readLater.length} 条稍后阅读 · {history.length} 条阅读历史
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              重新加载网站数据
            </button>
            <button
              type="button"
              onClick={() => void handleClearSwCache()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              清理离线缓存
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" /> 导出个人数据
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5" /> 导入个人数据
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={(e) => void handleImport(e)}
              className="hidden"
            />
          </div>
        </section>

        {/* Danger Zone with explicit 2-step confirmation */}
        <section className="rounded-xl border border-rose-200/80 bg-white p-4 space-y-3 dark:border-rose-900/50 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4" />
            <span>清理本地个人数据（需二次确认）</span>
          </h2>

          <div className="flex flex-wrap gap-2">
            {confirmClearHistory ? (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-2 text-xs dark:bg-rose-950/40">
                <span className="text-rose-700 dark:text-rose-300">确定清空所有阅读历史？</span>
                <button
                  type="button"
                  onClick={() => {
                    void clearHistory();
                    setConfirmClearHistory(false);
                    setFeedback('阅读历史已清空。');
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(false)}
                  className="rounded border border-slate-300 px-2 py-1 dark:border-slate-700"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearHistory(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> 清除阅读历史
              </button>
            )}

            {confirmClearAll ? (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-2 text-xs dark:bg-rose-950/40">
                <span className="text-rose-700 dark:text-rose-300">
                  警告：将永久清除本地收藏、稍后阅读、历史与全部设置！
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void clearAllPersonalData();
                    setConfirmClearAll(false);
                    setFeedback('已重置全部本地个人数据。');
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white"
                >
                  确认重置全部
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded border border-slate-300 px-2 py-1 dark:border-slate-700"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> 重置全部本地数据
              </button>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
};
