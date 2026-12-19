import React, { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { useApp } from '@/stores/AppContext';
import { useScrollRestore } from '@/hooks/useScrollRestore';

const DISCUSSION_TOPICS = [
  { id: 'all', name: '全部主题' },
  { id: 'tool-comparison', name: '工具对比与选型' },
  { id: 'pricing-quota', name: '订阅价格与额度' },
  { id: 'pitfalls', name: '踩坑与解决方案' },
  { id: 'indie-revenue', name: '独立开发与变现' },
  { id: 'beginner', name: '新手入门与体验' },
  { id: 'updates', name: '版本更新与变化' },
];

const TIME_WINDOWS = [
  { id: 'all', label: '全部 30 天', hours: 24 * 30 },
  { id: '7d', label: '近 7 天', hours: 24 * 7 },
  { id: '48h', label: '近 48 小时', hours: 48 },
];

export const HotDiscussionsPage: React.FC = () => {
  const { visiblePosts, dataset, loading } = useApp();
  const [topic, setTopic] = useState('all');
  const [sourceId, setSourceId] = useState('all');
  const [windowId, setWindowId] = useState('all');

  useScrollRestore(`hot:${topic}:${sourceId}:${windowId}`, !loading);

  const filtered = useMemo(() => {
    const win = TIME_WINDOWS.find((w) => w.id === windowId) || TIME_WINDOWS[0];
    const cutoff = Date.now() - win.hours * 3600 * 1000;

    return visiblePosts
      .filter((p) => {
        if (new Date(p.publishedAt).getTime() < cutoff) return false;
        if (sourceId !== 'all' && p.sourceId !== sourceId) return false;
        if (topic !== 'all' && !(p.discussionTopics || []).includes(topic)) return false;
        return true;
      })
      .sort((a, b) => {
        const scoreA = (a.popularityScore ?? 0) * 0.65 + a.relevanceScore * 0.35;
        const scoreB = (b.popularityScore ?? 0) * 0.65 + b.relevanceScore * 0.35;
        return scoreB - scoreA;
      });
  }, [visiblePosts, topic, sourceId, windowId]);

  const sources = (dataset?.sourcesPayload.sources || []).filter((s) => s.contentType === 'community' && s.enabled);

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">热门讨论专区</h1>
          </div>
          <span className="text-xs text-slate-400">{filtered.length} 条讨论</span>
        </div>

        {/* Topic pills */}
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {DISCUSSION_TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                topic === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Time & Platform filters */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
          <div className="flex items-center gap-1">
            {TIME_WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWindowId(w.id)}
                className={`rounded px-2 py-1 font-medium ${
                  windowId === w.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            aria-label="按社区平台筛选"
            className="ml-auto rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="all">全部已接入平台</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          该主题与时间窗口下暂无匹配的真实社区讨论。
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((post) => (
            <PostItem key={post.id} post={post} scrollKey={`hot:${topic}:${sourceId}:${windowId}`} />
          ))}
        </div>
      )}
    </Layout>
  );
};
