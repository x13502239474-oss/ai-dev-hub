import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, ExternalLink, Filter, PlusCircle, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { ManualSaveModal } from '@/components/ManualSaveModal';
import { useApp } from '@/stores/AppContext';
import { useScrollRestore } from '@/hooks/useScrollRestore';
import type { FeedTab, Post, SourceConfig } from '@/types';

interface HomePageProps {
  forcedTab?: FeedTab;
}

const TABS: { id: FeedTab; label: string }[] = [
  { id: 'recommended', label: '推荐' },
  { id: 'latest', label: '最新' },
  { id: 'hot', label: '热门' },
  { id: 'featured', label: '精选' },
  { id: 'following', label: '关注' },
];

function computeRecommendedScore(post: Post): number {
  const ageHours = Math.max(1, (Date.now() - new Date(post.publishedAt).getTime()) / 3600000);
  const recency = Math.max(10, 100 - ageHours * 0.6);
  const pop = post.popularityScore ?? 20;
  return post.relevanceScore * 0.45 + pop * 0.3 + recency * 0.25;
}

export const HomePage: React.FC<HomePageProps> = ({ forcedTab }) => {
  const {
    dataset,
    visiblePosts,
    loading,
    error,
    refreshData,
    prefs,
    homeFilter,
    setHomeFilter,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [activeManualSource, setActiveManualSource] = useState<SourceConfig | null>(null);
  const [manualSaveSource, setManualSaveSource] = useState<string | null>(null);

  const manualSources = useMemo(() => {
    const list = (dataset?.sourcesPayload.sources || []).filter(
      (s) => s.contentType === 'community' && s.tier === 'C'
    );
    return [...list].sort((a, b) => (a.id === 'xiaoheihe' ? -1 : b.id === 'xiaoheihe' ? 1 : 0));
  }, [dataset]);

  const urlSource = searchParams.get('source');
  useEffect(() => {
    if (urlSource && urlSource !== homeFilter.sourceId) {
      setHomeFilter((prev) => ({ ...prev, sourceId: urlSource, page: 1 }));
    }
  }, [urlSource, homeFilter.sourceId, setHomeFilter]);

  const activeTab: FeedTab = forcedTab || homeFilter.tab;
  const scrollKey = `feed:${activeTab}:${homeFilter.sourceId}`;
  useScrollRestore(scrollKey, !loading);

  const activeSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of visiblePosts) {
      counts.set(p.sourceId, (counts.get(p.sourceId) || 0) + 1);
    }
    return (dataset?.sourcesPayload.sources || [])
      .filter((s) => s.contentType === 'community' && (counts.get(s.id) || 0) > 0)
      .map((s) => ({ ...s, count: counts.get(s.id) || 0 }));
  }, [dataset, visiblePosts]);

  const filteredPosts = useMemo(() => {
    let list = visiblePosts;

    if (homeFilter.sourceId !== 'all') {
      list = list.filter((p) => p.sourceId === homeFilter.sourceId);
    }

    if (activeTab === 'following') {
      const toolSet = new Set(prefs.followedTools);
      const modelSet = new Set(prefs.followedModels);
      const sourceSet = new Set(prefs.followedSources);
      const kwList = prefs.followedKeywords.map((k) => k.toLowerCase());

      list = list.filter((p) => {
        if (sourceSet.has(p.sourceId)) return true;
        if (p.tools.some((t) => toolSet.has(t))) return true;
        if (p.models.some((m) => modelSet.has(m))) return true;
        const text = `${p.title} ${p.summary} ${p.tags.join(' ')}`.toLowerCase();
        return kwList.some((k) => k && text.includes(k));
      });
    } else if (activeTab === 'featured') {
      list = list.filter(
        (p) =>
          p.relevanceScore >= 40 ||
          (p.summary.length >= 40 && (p.popularityScore ?? 0) >= 35)
      );
    }

    const sorted = [...list];
    if (activeTab === 'latest') {
      sorted.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    } else if (activeTab === 'hot') {
      sorted.sort((a, b) => {
        const aHas = a.popularityScore !== null;
        const bHas = b.popularityScore !== null;
        if (aHas && bHas) return (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
        if (aHas) return -1;
        if (bHas) return 1;
        return b.relevanceScore - a.relevanceScore;
      });
    } else if (activeTab === 'featured') {
      sorted.sort(
        (a, b) =>
          b.relevanceScore * 0.6 +
          (b.popularityScore ?? 15) * 0.4 -
          (a.relevanceScore * 0.6 + (a.popularityScore ?? 15) * 0.4)
      );
    } else {
      sorted.sort((a, b) => computeRecommendedScore(b) - computeRecommendedScore(a));
    }

    return sorted;
  }, [visiblePosts, homeFilter.sourceId, activeTab, prefs]);

  const pageSize = prefs.pageSize || 20;
  const visibleSlice = filteredPosts.slice(0, homeFilter.page * pageSize);
  const hasMore = visibleSlice.length < filteredPosts.length;

  const handleSelectSource = (sourceId: string) => {
    setHomeFilter((prev) => ({ ...prev, sourceId, page: 1 }));
    if (sourceId === 'all') {
      searchParams.delete('source');
    } else {
      searchParams.set('source', sourceId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <Layout onOpenMobileFilter={() => setMobileFilterOpen(true)}>
      {/* Compact Feed Tab Bar — straight into real posts, zero marketing hero */}
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 dark:border-slate-800">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHomeFilter((prev) => ({ ...prev, tab: t.id, page: 1 }))}
                  className={`relative whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 shrink-0 pl-2">
            <span>共 {filteredPosts.length} 条真实帖子</span>
          </div>
        </div>

        {/* Platform Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 no-scrollbar">
          <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0 mr-0.5" />
          <button
            type="button"
            onClick={() => handleSelectSource('all')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              homeFilter.sourceId === 'all'
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            全部平台
          </button>
          {activeSources.map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => handleSelectSource(src.id)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                homeFilter.sourceId === src.id
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {src.shortName}
              <span className="ml-1 opacity-60">{src.count}</span>
            </button>
          ))}
        </div>

        {/* Manual C-tier community quick-access row (Xiaoheihe pinned first, honestly marked as manual entry) */}
        {manualSources.length > 0 && (
          <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-800">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <Compass className="h-3.5 w-3.5 text-amber-500 shrink-0 mr-0.5" />
              <span className="whitespace-nowrap text-[11px] font-medium text-slate-400 mr-0.5">
                手动直达:
              </span>
              {manualSources.map((src) => {
                const selected = activeManualSource?.id === src.id;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setActiveManualSource(selected ? null : src)}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200'
                        : 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-amber-400 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span>{src.id === 'xiaoheihe' ? '小黑盒 AI 专区' : src.shortName}</span>
                    <span className="text-[10px] text-amber-600 dark:text-amber-400">手动</span>
                  </button>
                );
              })}
            </div>

            {activeManualSource && (
              <div className="mt-2.5 rounded-lg border border-amber-200/80 bg-amber-50/50 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activeManualSource.name}
                    </span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                      C 类 · 暂不支持自动同步
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveManualSource(null)}
                    aria-label="收起快捷入口"
                    className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mb-2 text-[11px] text-slate-600 dark:text-slate-400">
                  {activeManualSource.notes}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(activeManualSource.quickLinks || []).map((ql) => (
                    <a
                      key={ql.url}
                      href={ql.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <span>{ql.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick={() => setManualSaveSource(activeManualSource.shortName)}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                  >
                    <PlusCircle className="h-3 w-3" />
                    <span>保存该平台帖子链接</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hot tab honest engagement notice */}
      {activeTab === 'hot' && (
        <div className="mb-3 rounded-lg border border-slate-200/80 bg-white px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          热门排序仅基于各平台真实公开的点赞、回复与浏览量做跨平台归一化计算；不提供互动数据的 RSS 源按主题相关度排序，绝不伪造热度。
        </div>
      )}

      {/* Following tab shortcut */}
      {activeTab === 'following' && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <span>
            已关注 {prefs.followedTools.length} 个工具 · {prefs.followedModels.length} 个模型 ·{' '}
            {prefs.followedKeywords.length} 个关键词 · {prefs.followedSources.length} 个社区
          </span>
          <Link to="/follows" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            管理关注
          </Link>
        </div>
      )}

      {/* Loading / Error / Empty / Feed List */}
      {loading ? (
        <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse border-b border-slate-100 py-3 last:border-0 dark:border-slate-800">
              <div className="mb-2 h-3 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mb-2 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-white p-6 text-center dark:border-rose-900/50 dark:bg-slate-900">
          <p className="mb-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4" />
            重试加载
          </button>
        </div>
      ) : visibleSlice.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            当前筛选条件下暂无匹配的真实帖子
          </p>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            可尝试切换平台、放宽屏蔽词，或在「社区平台」中查看手动访问入口。
          </p>
          <button
            type="button"
            onClick={() => {
              handleSelectSource('all');
              setHomeFilter((prev) => ({ ...prev, tab: 'recommended', page: 1 }));
            }}
            className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
            {visibleSlice.map((post) => (
              <PostItem key={post.id} post={post} scrollKey={scrollKey} />
            ))}
          </div>

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setHomeFilter((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                加载更多（剩余 {filteredPosts.length - visibleSlice.length} 条）
              </button>
            </div>
          )}
        </>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/50 backdrop-blur-xs lg:hidden">
          <div className="w-full rounded-t-2xl border-t border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 pb-safe">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold">
                <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                <span>筛选信息流</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4">
              <div className="mb-2 text-xs font-medium text-slate-500">按来源社区筛选</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectSource('all');
                    setMobileFilterOpen(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    homeFilter.sourceId === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  全部平台
                </button>
                {activeSources.map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => {
                      handleSelectSource(src.id);
                      setMobileFilterOpen(false);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      homeFilter.sourceId === src.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {src.shortName} ({src.count})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <Link
                to="/follows"
                onClick={() => setMobileFilterOpen(false)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400"
              >
                前往关注与屏蔽设置 →
              </Link>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-blue-600"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      <ManualSaveModal
        open={manualSaveSource !== null}
        defaultSourceName={manualSaveSource || '小黑盒'}
        onClose={() => setManualSaveSource(null)}
      />
    </Layout>
  );
};
