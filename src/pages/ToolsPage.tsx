import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ExternalLink, Heart, Wrench } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { useApp } from '@/stores/AppContext';

type ToolSubTab = 'latest' | 'hot' | 'experience' | 'pricing' | 'issues' | 'practice' | 'releases';

const SUB_TABS: { id: ToolSubTab; label: string }[] = [
  { id: 'latest', label: '最新帖子' },
  { id: 'hot', label: '热门讨论' },
  { id: 'experience', label: '使用体验' },
  { id: 'pricing', label: '价格与额度' },
  { id: 'issues', label: '问题与解决' },
  { id: 'practice', label: '项目实战' },
  { id: 'releases', label: '版本更新' },
];

export const ToolsPage: React.FC = () => {
  const { toolId } = useParams<{ toolId?: string }>();
  const { dataset, visiblePosts, prefs, toggleFollow } = useApp();
  const [subTab, setSubTab] = useState<ToolSubTab>('latest');

  const tools = dataset?.tools || [];
  const selectedTool = useMemo(
    () => (toolId ? tools.find((t) => t.id === toolId) : null),
    [tools, toolId]
  );

  const toolPosts = useMemo(() => {
    if (!selectedTool) return [];
    const base = visiblePosts.filter((p) => p.tools.includes(selectedTool.id));
    if (subTab === 'hot') {
      return [...base].sort((a, b) => (b.popularityScore ?? b.relevanceScore) - (a.popularityScore ?? a.relevanceScore));
    }
    if (subTab === 'experience') {
      return base.filter((p) => /(体验|测评|评测|对比|好用|感受|实测)/.test(`${p.title} ${p.summary}`));
    }
    if (subTab === 'pricing') {
      return base.filter((p) => /(价格|额度|订阅|免费|限额|充值|性价比|token)/i.test(`${p.title} ${p.summary}`));
    }
    if (subTab === 'issues') {
      return base.filter((p) => /(踩坑|避坑|报错|问题|解决|bug|失败|限制)/i.test(`${p.title} ${p.summary}`));
    }
    if (subTab === 'practice') {
      return base.filter((p) => (p.practiceCategories || []).length > 0 || /(实战|项目|开发|搭建)/.test(p.title));
    }
    return [...base].sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }, [selectedTool, visiblePosts, subTab]);

  const relatedProjects = useMemo(() => {
    if (!selectedTool) return [];
    const projects = dataset?.projectsPayload.projects || [];
    return projects.filter((proj) => {
      const hay = `${proj.name} ${proj.description}`.toLowerCase();
      return selectedTool.aliases.some((a) => hay.includes(a.toLowerCase()));
    });
  }, [selectedTool, dataset]);

  if (selectedTool) {
    const isFollowed = prefs.followedTools.includes(selectedTool.id);
    return (
      <Layout>
        <div className="mb-3">
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回全部 AI 编程工具
          </Link>
        </div>

        <section className="mb-3 rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">{selectedTool.name}</h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{selectedTool.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFollow('followedTools', selectedTool.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  isFollowed
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {isFollowed ? <Check className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                <span>{isFollowed ? '已关注' : '关注工具'}</span>
              </button>
              <a
                href={selectedTool.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                <span>官网</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-3 no-scrollbar dark:border-slate-800">
            {SUB_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                  subTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {subTab === 'releases' ? (
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-semibold">关联开源仓库与版本更新</h2>
            {relatedProjects.length === 0 ? (
              <p className="text-xs text-slate-500">
                当前未在已跟踪的开源仓库中匹配到 {selectedTool.name} 的 Release（闭源工具请访问上方官方网站查看官方更新日志，本平台绝不编造版本信息）。
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {relatedProjects.map((proj) => (
                  <div key={proj.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={proj.releaseUrl || proj.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-sm text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {proj.name}
                      </a>
                      {proj.latestVersion && (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {proj.latestVersion}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{proj.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : toolPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            近 30 天真实采集中暂未匹配到关于「{selectedTool.name}」在此分类下的社区帖子。
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
            {toolPosts.map((post) => (
              <PostItem key={post.id} post={post} />
            ))}
          </div>
        )}
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">AI 编程工具专区</h1>
          </div>
          <span className="text-xs text-slate-400">收录 {tools.length} 个主流工具</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          每个工具页面仅展示从中文开发者社区真实聚合的相关帖子，不编造价格、功能或版本信息。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tools.map((tool) => {
          const isFollowed = prefs.followedTools.includes(tool.id);
          const count = visiblePosts.filter((p) => p.tools.includes(tool.id)).length;
          return (
            <div
              key={tool.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/tools/${tool.id}`}
                    className="text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                  >
                    {tool.name}
                  </Link>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {count} 帖
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {tool.description}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => toggleFollow('followedTools', tool.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    isFollowed
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {isFollowed ? <Check className="h-3 w-3" /> : <Heart className="h-3 w-3" />}
                  <span>{isFollowed ? '已关注' : '关注'}</span>
                </button>
                <div className="flex items-center gap-3 text-xs">
                  <a
                    href={tool.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    官网
                  </a>
                  <Link
                    to={`/tools/${tool.id}`}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    进入专区 →
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
};
