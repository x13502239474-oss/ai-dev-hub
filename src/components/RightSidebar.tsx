import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Compass, ExternalLink, Hash, PlusCircle, Sparkles, Wrench } from 'lucide-react';
import { useApp } from '@/stores/AppContext';
import { formatRelativeTime } from '@/utils/format';

interface RightSidebarProps {
  onOpenManualSave: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({ onOpenManualSave }) => {
  const { dataset, visiblePosts } = useApp();

  const trending = dataset?.keywordsPayload.trending.slice(0, 12) || [];
  const topTools = [...(dataset?.tools || [])]
    .sort((a, b) => b.postCount - a.postCount)
    .slice(0, 8);
  const statusSummary = dataset?.sourceStatusPayload;
  const xiaoheihe = dataset?.sourcesPayload.sources.find((s) => s.id === 'xiaoheihe');
  const todaysPicks = [...visiblePosts]
    .sort((a, b) => (b.relevanceScore + (b.popularityScore ?? 0)) - (a.relevanceScore + (a.popularityScore ?? 0)))
    .slice(0, 4);

  return (
    <>
      {/* Xiaoheihe AI Community Quick Access (C-tier honest manual entry) */}
      {xiaoheihe && (
        <section className="rounded-xl border border-amber-200/80 bg-white p-4 dark:border-amber-900/50 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Compass className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>小黑盒 AI 专区</span>
            </h2>
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              C 类 · 手动入口
            </span>
          </div>
          <p className="mb-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            暂不支持自动同步，提供直达搜索入口与本地外链收藏：
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(xiaoheihe.quickLinks || []).slice(0, 6).map((ql) => (
              <a
                key={ql.url}
                href={ql.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span>{ql.label}</span>
                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenManualSave}
            className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>手动保存小黑盒帖子链接</span>
          </button>
        </section>
      )}

      {/* Trending keywords */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Hash className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>热门关键词</span>
          </h2>
          <Link to="/search" className="text-xs text-blue-600 hover:underline dark:text-blue-400">
            全文搜索
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {trending.length > 0 ? (
            trending.map((item) => (
              <Link
                key={item.keyword}
                to={`/search?q=${encodeURIComponent(item.keyword)}`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-blue-500"
              >
                <span>{item.keyword}</span>
                <span className="text-[10px] text-slate-400">{item.count}</span>
              </Link>
            ))
          ) : (
            <span className="text-xs text-slate-400">暂无关键词统计</span>
          )}
        </div>
      </section>

      {/* Popular AI tools */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Wrench className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>AI 编程工具专区</span>
          </h2>
          <Link to="/tools" className="text-xs text-blue-600 hover:underline dark:text-blue-400">
            全部
          </Link>
        </div>
        <div className="space-y-1.5">
          {topTools.map((tool) => (
            <Link
              key={tool.id}
              to={`/tools/${tool.id}`}
              className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70"
            >
              <span className="font-medium text-slate-700 dark:text-slate-200">{tool.shortName}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {tool.postCount} 帖
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Today's picks */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>今日精选</span>
          </h2>
          <Link to="/digest" className="text-xs text-blue-600 hover:underline dark:text-blue-400">
            每日简报
          </Link>
        </div>
        <div className="space-y-2.5">
          {todaysPicks.map((p) => (
            <Link
              key={p.id}
              to={`/post/${encodeURIComponent(p.id)}`}
              className="block group"
            >
              <div className="line-clamp-2 text-xs font-medium leading-snug text-slate-800 group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-blue-400">
                {p.title}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {p.sourceName} · {formatRelativeTime(p.publishedAt)}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Data Source Health Status */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>数据源状态</span>
          </h2>
          <Link
            to="/sources-status"
            className="inline-flex items-center gap-0.5 text-xs text-blue-600 hover:underline dark:text-blue-400"
          >
            详情 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {statusSummary && (
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>正常自动同步</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {statusSummary.succeededSources} / {statusSummary.totalSources} 源
              </span>
            </div>
            <div className="flex justify-between">
              <span>已聚合真实帖子</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {dataset?.postsPayload.totalCount ?? 0} 条
              </span>
            </div>
            <div className="flex justify-between">
              <span>最近数据更新</span>
              <span>{formatRelativeTime(statusSummary.lastRunAt)}</span>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onOpenManualSave}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>保存小黑盒 / 贴吧 / 知乎外链</span>
        </button>
      </section>
    </>
  );
};
