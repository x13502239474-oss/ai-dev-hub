import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, ExternalLink, Trash2 } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import { formatRelativeTime } from '@/utils/format';

export const ReadLaterPage: React.FC = () => {
  const { readLater, removeReadLater } = useApp();

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">稍后阅读</h1>
          </div>
          <span className="text-xs text-slate-400">{readLater.length} 篇待读</span>
        </div>
      </div>

      {readLater.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          稍后阅读清单为空。在任意帖子右侧点击时钟图标即可加入。
        </div>
      ) : (
        <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {readLater.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 text-xs text-slate-400">
                  {item.sourceName} · 加入于 {formatRelativeTime(item.addedAt)}
                </div>
                <Link
                  to={`/post/${encodeURIComponent(item.id)}`}
                  className="text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                >
                  {item.title}
                </Link>
                {item.summary && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.summary}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={item.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded p-1.5 text-slate-400 hover:text-blue-600"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => void removeReadLater(item.id)}
                  aria-label="移出稍后阅读"
                  className="rounded p-1.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
};

export const HistoryPage: React.FC = () => {
  const { history, removeHistoryItem, clearHistory } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">阅读历史</h1>
          </div>
          {history.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void clearHistory();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-medium text-white"
                  >
                    确认清空全部
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700"
                  >
                    取消
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> 清空历史
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          暂无阅读记录。点击查看任意帖子详情后会自动记录在本地 IndexedDB 中。
        </div>
      ) : (
        <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {history.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/post/${encodeURIComponent(item.id)}`}
                  className="block truncate text-sm font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
                >
                  {item.title}
                </Link>
                <div className="mt-0.5 text-xs text-slate-400">
                  {item.sourceName} · 阅读于 {formatRelativeTime(item.readAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void removeHistoryItem(item.id)}
                aria-label="删除此条记录"
                className="rounded p-1.5 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
};
