import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Download,
  ExternalLink,
  FolderPlus,
  PlusCircle,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { ManualSaveModal } from '@/components/ManualSaveModal';
import { useApp } from '@/stores/AppContext';
import type { ExportBundle } from '@/types';
import { formatRelativeTime } from '@/utils/format';

export const BookmarksPage: React.FC = () => {
  const {
    bookmarks,
    allFolders,
    addCustomFolder,
    updateBookmarkMeta,
    removeBookmark,
    exportPersonalData,
    importPersonalData,
  } = useApp();

  const [folderFilter, setFolderFilter] = useState('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'auto' | 'manual'>('all');
  const [query, setQuery] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFolder, setEditFolder] = useState('');
  const [editNote, setEditNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookmarks.filter((b) => {
      if (folderFilter !== 'all' && b.folder !== folderFilter) return false;
      if (originFilter === 'auto' && b.isManual) return false;
      if (originFilter === 'manual' && !b.isManual) return false;
      if (q) {
        const hay = `${b.title} ${b.summary} ${b.note} ${b.sourceName} ${b.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [bookmarks, folderFilter, originFilter, query]);

  const handleExport = async () => {
    const bundle = await exportPersonalData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-dev-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('已导出本地 JSON 备份（包含收藏、稍后阅读、历史与关注设置）。');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ExportBundle;
      await importPersonalData(parsed);
      setStatusMsg('导入成功！本地收藏与偏好已恢复。');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '导入失败，请检查 JSON 文件格式。');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolder.trim()) return;
    addCustomFolder(newFolder.trim());
    setNewFolder('');
  };

  return (
    <Layout>
      {/* Mobile quick links to ReadLater / History */}
      <div className="mb-3 flex gap-2 lg:hidden">
        <Link
          to="/bookmarks"
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          收藏夹 ({bookmarks.length})
        </Link>
        <Link
          to="/read-later"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          稍后阅读
        </Link>
        <Link
          to="/history"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          阅读历史
        </Link>
      </div>

      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">本地收藏夹（IndexedDB）</h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              保存外部帖子
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" /> 导出 JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5" /> 导入 JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
          </div>
        </div>

        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          收藏记录保存在本机浏览器中（含原文摘要与链接，即使远端 30 天滚动清理也不会丢失）。跨设备迁移请使用上方 JSON 导入/导出功能（无云端自动同步）。
        </p>

        {statusMsg && (
          <div className="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {statusMsg}
          </div>
        )}

        {/* Search & Origin Filter */}
        <div className="mb-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索收藏标题、备注、标签…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex items-center gap-1 text-xs">
            {[
              { id: 'all', label: '全部' },
              { id: 'auto', label: '站内收藏' },
              { id: 'manual', label: '手动外链' },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOriginFilter(o.id as 'all' | 'auto' | 'manual')}
                className={`rounded-md px-2.5 py-1.5 font-medium ${
                  originFilter === o.id
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Folder tabs + Add custom folder */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFolderFilter('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              folderFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            全部分类 ({bookmarks.length})
          </button>
          {allFolders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                folderFilter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddFolder} className="mt-3 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <input
            type="text"
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            placeholder="新建自定义收藏分类…"
            className="flex-1 max-w-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            <FolderPlus className="h-3.5 w-3.5" /> 添加分类
          </button>
        </form>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          暂无收藏记录。可在帖子列表中点击收藏按钮，或点击「保存外部帖子」添加来自小黑盒、贴吧、知乎的链接。
        </div>
      ) : (
        <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((item) => (
            <div key={item.id} className="p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700 dark:text-slate-200">{item.sourceName}</span>
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {item.folder}
                </span>
                {item.isManual && (
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    手动保存外链
                  </span>
                )}
                <span className="ml-auto text-[11px] text-slate-400">
                  收藏于 {formatRelativeTime(item.savedAt)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                {item.isManual ? (
                  <a
                    href={item.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                  >
                    {item.title}
                  </a>
                ) : (
                  <Link
                    to={`/post/${encodeURIComponent(item.id)}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                  >
                    {item.title}
                  </Link>
                )}
                <a
                  href={item.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 p-1 text-slate-400 hover:text-blue-600"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {item.note && (
                <p className="mt-1.5 rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  备注：{item.note}
                </p>
              )}

              {editingId === item.id ? (
                <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
                  <select
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {allFolders.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="备注内容…"
                    className="flex-1 rounded border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void updateBookmarkMeta(item.id, editFolder, editNote);
                      setEditingId(null);
                    }}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white"
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditFolder(item.folder);
                      setEditNote(item.note);
                    }}
                    className="hover:text-blue-600"
                  >
                    编辑分类与备注
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeBookmark(item.id)}
                    className="inline-flex items-center gap-1 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" /> 删除
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ManualSaveModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </Layout>
  );
};
