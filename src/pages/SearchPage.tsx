import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Search, Trash2, X } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { useApp } from '@/stores/AppContext';
import { formatCompactNumber } from '@/utils/format';

export const SearchPage: React.FC = () => {
  const { dataset, visiblePosts, prefs, addRecentSearch, clearRecentSearches } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') || '';
  const [input, setInput] = useState(initialQ);
  const [debouncedQ, setDebouncedQ] = useState(initialQ);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'latest' | 'hot'>('relevance');

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    if (qParam !== input) {
      setInput(qParam);
      setDebouncedQ(qParam);
    }
  }, [searchParams]);

  // Debounce local search input
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = input.trim();
      setDebouncedQ(trimmed);
      if (trimmed) {
        setSearchParams({ q: trimmed }, { replace: true });
        addRecentSearch(trimmed);
      } else {
        setSearchParams({}, { replace: true });
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [input, addRecentSearch, setSearchParams]);

  const queryLower = debouncedQ.toLowerCase();
  const terms = useMemo(
    () => queryLower.split(/\s+/).filter(Boolean),
    [queryLower]
  );

  const postResults = useMemo(() => {
    if (terms.length === 0) return [];
    const matched = visiblePosts
      .filter((p) => {
        if (sourceFilter !== 'all' && p.sourceId !== sourceFilter) return false;
        const hay = [
          p.title,
          p.summary,
          p.author || '',
          p.sourceName,
          ...p.tags,
          ...p.tools,
          ...p.models,
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .map((p) => {
        const titleLower = p.title.toLowerCase();
        let matchScore = 0;
        for (const t of terms) {
          if (titleLower.includes(t)) matchScore += 40;
          if (p.tags.some((tag) => tag.toLowerCase().includes(t))) matchScore += 20;
          if (p.summary.toLowerCase().includes(t)) matchScore += 10;
        }
        return { post: p, matchScore };
      });

    if (sortBy === 'latest') {
      matched.sort(
        (a, b) => new Date(b.post.publishedAt).getTime() - new Date(a.post.publishedAt).getTime()
      );
    } else if (sortBy === 'hot') {
      matched.sort(
        (a, b) =>
          (b.post.popularityScore ?? b.post.relevanceScore) -
          (a.post.popularityScore ?? a.post.relevanceScore)
      );
    } else {
      matched.sort((a, b) => b.matchScore - a.matchScore);
    }
    return matched.map((m) => m.post);
  }, [visiblePosts, terms, sourceFilter, sortBy]);

  const projectResults = useMemo(() => {
    if (terms.length === 0) return [];
    return (dataset?.projectsPayload.projects || []).filter((proj) => {
      const hay = `${proj.name} ${proj.description} ${proj.language || ''} ${proj.category}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [dataset, terms]);

  const hotKeywords = dataset?.keywordsPayload.suggestedKeywords || [
    'Antigravity',
    'Claude Code',
    'Codex',
    'Cursor',
    'DeepSeek',
    'MCP',
    'PWA',
    'AI Agent',
    '独立开发',
    '踩坑',
  ];

  const suggestions = useMemo(() => {
    if (!input.trim()) return [];
    const q = input.trim().toLowerCase();
    const pool = [
      ...hotKeywords,
      ...(dataset?.keywordsPayload.trending.map((t) => t.keyword) || []),
    ];
    return [...new Set(pool)]
      .filter((k) => k.toLowerCase().includes(q) && k.toLowerCase() !== q)
      .slice(0, 6);
  }, [input, hotKeywords, dataset]);

  const activeSources = (dataset?.sourcesPayload.sources || []).filter(
    (s) => s.contentType === 'community' && s.enabled
  );

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="本地全文搜索帖子标题、摘要、作者、工具、模型、标签或开源项目…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          {input && (
            <button
              type="button"
              onClick={() => setInput('')}
              aria-label="清空搜索词"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Autocomplete suggestions */}
        {suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-400">搜索建议：</span>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setInput(s)}
                className="rounded bg-blue-50 px-2 py-0.5 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Filters when searching */}
        {debouncedQ && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="flex items-center gap-2">
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="all">全部平台</option>
                {activeSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1">
                {[
                  { id: 'relevance', label: '相关度' },
                  { id: 'latest', label: '最新' },
                  { id: 'hot', label: '热门' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id as 'relevance' | 'latest' | 'hot')}
                    className={`rounded px-2 py-1 font-medium ${
                      sortBy === s.id
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-slate-400">
              找到 {postResults.length} 条帖子 · {projectResults.length} 个开源项目
            </span>
          </div>
        )}
      </div>

      {/* Empty query view: Recent searches & Hot keywords */}
      {!debouncedQ ? (
        <div className="space-y-3">
          {prefs.recentSearches.length > 0 && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-500">最近搜索</h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" /> 清除历史
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {prefs.recentSearches.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setInput(q)}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-2.5 text-xs font-semibold text-slate-500">热门搜索关键词</h2>
            <div className="flex flex-wrap gap-1.5">
              {hotKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setInput(kw)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {kw}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : postResults.length === 0 && projectResults.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            未在已聚合的本地数据中找到与「{debouncedQ}」相关的内容
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            可尝试更短的关键词，或直接前往原社区（如小黑盒、百度贴吧、知乎、V2EX）站内搜索：
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(dataset?.sourcesPayload.sources || []).slice(0, 6).map((s) => (
              <a
                key={s.id}
                href={s.searchUrlTemplate.replace('{query}', encodeURIComponent(debouncedQ))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
              >
                去 {s.shortName} 搜
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {projectResults.length > 0 && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                匹配的开源项目（{projectResults.length}）
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {projectResults.slice(0, 6).map((proj) => (
                  <div key={proj.id} className="flex items-start justify-between gap-2 py-2">
                    <div>
                      <a
                        href={proj.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {proj.name}
                      </a>
                      <p className="text-xs text-slate-500">{proj.description}</p>
                    </div>
                    {typeof proj.stars === 'number' && (
                      <span className="shrink-0 text-xs text-slate-500">★ {formatCompactNumber(proj.stars)}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {postResults.length > 0 && (
            <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
              {postResults.map((post) => (
                <PostItem key={post.id} post={post} scrollKey={`search:${debouncedQ}`} />
              ))}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
};
