import React, { useMemo, useState } from 'react';
import { Code2, ExternalLink, FolderGit2, Star, Tag } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import { formatCompactNumber, formatRelativeTime } from '@/utils/format';

export const ProjectsPage: React.FC = () => {
  const { dataset } = useApp();
  const projects = dataset?.projectsPayload.projects || [];

  const [category, setCategory] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'release' | 'repository'>('all');
  const [sortBy, setSortBy] = useState<'stars' | 'updated'>('stars');

  const categories = useMemo(() => {
    const set = new Set(projects.map((p) => p.category).filter(Boolean));
    return ['all', ...set];
  }, [projects]);

  const filtered = useMemo(() => {
    return projects
      .filter((p) => {
        if (category !== 'all' && p.category !== category) return false;
        if (typeFilter === 'release' && !p.latestVersion) return false;
        if (typeFilter === 'repository' && p.itemType !== 'repository') return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'updated') {
          return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
        }
        return (b.stars ?? 0) - (a.stars ?? 0);
      });
  }, [projects, category, typeFilter, sortBy]);

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderGit2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">开源项目与版本更新</h1>
          </div>
          <span className="text-xs text-slate-400">共 {filtered.length} 个项目</span>
        </div>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          独立于社区帖子的数据源：追踪 GitHub 官方 AI 编程工具 / MCP / Agent 仓库版本动态与 HelloGitHub 中文开源精选。
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                category === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat === 'all' ? '全部分类' : cat}
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: '全部' },
              { id: 'release', label: '含版本更新' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTypeFilter(item.id as 'all' | 'release')}
                className={`rounded px-2 py-1 font-medium ${
                  typeFilter === item.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">排序：</span>
            <button
              type="button"
              onClick={() => setSortBy('stars')}
              className={`rounded px-2 py-1 font-medium ${
                sortBy === 'stars'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-500'
              }`}
            >
              按 Star
            </button>
            <button
              type="button"
              onClick={() => setSortBy('updated')}
              className={`rounded px-2 py-1 font-medium ${
                sortBy === 'updated'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-500'
              }`}
            >
              按最近更新
            </button>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {filtered.map((proj) => (
          <div key={proj.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={proj.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                  >
                    <span>{proj.name}</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                  </a>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {proj.category}
                  </span>
                  {proj.latestVersion && (
                    <a
                      href={proj.releaseUrl || proj.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 hover:underline dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <Tag className="h-3 w-3" />
                      {proj.latestVersion}
                    </a>
                  )}
                </div>
                {proj.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {proj.description}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              {proj.language && (
                <span className="inline-flex items-center gap-1">
                  <Code2 className="h-3.5 w-3.5" />
                  {proj.language}
                </span>
              )}
              {typeof proj.stars === 'number' && (
                <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  {formatCompactNumber(proj.stars)}
                </span>
              )}
              {proj.updatedAt && <span>更新于 {formatRelativeTime(proj.updatedAt)}</span>}
              <span className="ml-auto text-[11px] text-slate-400">来源：{proj.sourceName}</span>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
};
