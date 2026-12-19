import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Compass,
  ExternalLink,
  Heart,
  Plus,
  PlusCircle,
  Rss,
  Trash2,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { ManualSaveModal } from '@/components/ManualSaveModal';
import { useApp } from '@/stores/AppContext';
import { formatRelativeTime, getTierMeta, isSafeExternalUrl } from '@/utils/format';

export const CommunitiesPage: React.FC = () => {
  const {
    dataset,
    visiblePosts,
    prefs,
    toggleFollow,
    addCustomCommunity,
    removeCustomCommunity,
  } = useApp();

  const [manualModalSource, setManualModalSource] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [formErr, setFormErr] = useState('');

  const rawSources = dataset?.sourcesPayload.sources || [];
  // Pin 小黑盒 AI 专区 at the very top of Communities page per user priority, while honestly keeping C-tier badge
  const sources = [...rawSources].sort((a, b) => {
    if (a.id === 'xiaoheihe') return -1;
    if (b.id === 'xiaoheihe') return 1;
    return 0;
  });
  const statusMap = dataset?.sourceStatusPayload.statuses || {};

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (!name.trim() || !isSafeExternalUrl(url.trim())) {
      setFormErr('请填写有效的社区名称与 http(s) 网址。');
      return;
    }
    addCustomCommunity({
      name: name.trim(),
      url: url.trim(),
      rssUrl: rssUrl.trim() || undefined,
      description: desc.trim() || undefined,
    });
    setName('');
    setUrl('');
    setRssUrl('');
    setDesc('');
  };

  return (
    <Layout>
      {/* Mobile-friendly quick discovery links */}
      <div className="mb-3 flex flex-wrap gap-2 lg:hidden">
        {[
          { to: '/digest', label: '每日简报' },
          { to: '/models', label: '大模型专区' },
          { to: '/practice', label: '开发实战' },
          { to: '/projects', label: '开源项目' },
          { to: '/sources-status', label: '数据源状态' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">发现社区平台</h1>
          </div>
          <button
            type="button"
            onClick={() => setManualModalSource('小黑盒')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>手动保存外部帖子</span>
          </button>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          如实区分 A 类（已自动接入）、B 类（有限接入）、C 类（仅提供社区入口，暂不支持自动同步）与 D 类（暂时不可用），绝不将未自动同步的平台伪装成已接入。
        </p>
      </div>

      {/* Platform cards */}
      <div className="space-y-3">
        {sources.map((src) => {
          const runtime = statusMap[src.id];
          const effectiveTier = runtime?.effectiveTier || src.tier;
          const tierMeta = getTierMeta(effectiveTier);
          const postCount = visiblePosts.filter((p) => p.sourceId === src.id).length;
          const isFollowed = prefs.followedSources.includes(src.id);

          return (
            <section
              key={src.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: src.color }}
                    />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">{src.name}</h2>
                    <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${tierMeta.className}`}>
                      {tierMeta.label}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {src.contentType === 'opensource' ? '开源项目源' : '社区讨论'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {src.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {src.contentType === 'community' && (
                    <button
                      type="button"
                      onClick={() => toggleFollow('followedSources', src.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                        isFollowed
                          ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isFollowed ? <Check className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                      <span>{isFollowed ? '已关注' : '关注'}</span>
                    </button>
                  )}
                  <a
                    href={src.aiUrl || src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-200"
                  >
                    <span>访问社区</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Status details */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>接入方式：{src.method}</span>
                {runtime?.lastSuccessAt && (
                  <span>最近成功同步：{formatRelativeTime(runtime.lastSuccessAt)}</span>
                )}
                {src.tier === 'C' && (
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    仅提供社区入口（暂不支持自动同步）
                  </span>
                )}
              </div>

              {runtime?.status === 'error' && runtime.lastError && (
                <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                  最近同步状态：{runtime.lastError}
                </p>
              )}

              {/* Quick links for C-tier platforms (Xiaoheihe, Tieba, ModelScope, Zhihu) */}
              {src.quickLinks && src.quickLinks.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 mr-1">快捷入口：</span>
                  {src.quickLinks.map((ql) => (
                    <a
                      key={ql.url}
                      href={ql.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>{ql.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                    </a>
                  ))}
                </div>
              )}

              {/* Bottom actions */}
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                {src.contentType === 'community' && postCount > 0 && (
                  <Link
                    to={`/?source=${src.id}`}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    查看该平台已聚合的 {postCount} 条帖子 →
                  </Link>
                )}
                {src.contentType === 'opensource' && (
                  <Link
                    to="/projects"
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    查看已同步的开源项目 →
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setManualModalSource(src.shortName)}
                  className="text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                >
                  + 手动收藏该平台帖子链接
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Custom local community bookmarks & honest RSS explanation */}
      <section className="mt-5 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center gap-2">
          <Rss className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-bold">本地自定义社区书签与 RSS 说明</h2>
        </div>
        <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-400">
          由于本项目采用零服务器成本的 GitHub Pages 纯静态架构，浏览器端无法直接修改 GitHub 仓库配置文件，也不能绕过浏览器跨域限制抓取任意第三方 RSS。
          你可以在下方保存常用社区/RSS 书签供个人快速跳转；如需让某个公开 RSS 加入公共自动采集流程，请修改仓库中的
          <code className="mx-1 rounded bg-slate-200 px-1 py-0.5 text-[11px] dark:bg-slate-700">config/sources.json</code>
          并重新运行 GitHub Actions 工作流。
        </p>

        <form onSubmit={handleAddCustom} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="社区名称（如：某 AI 编程论坛）"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="社区网址（https://...）"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="url"
            value={rssUrl}
            onChange={(e) => setRssUrl(e.target.value)}
            placeholder="RSS 地址（可选，备忘用）"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="简短备注（可选）"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </button>
          </div>
        </form>
        {formErr && <p className="mt-1.5 text-xs text-rose-600">{formErr}</p>}

        {prefs.customCommunities.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100 pt-2 dark:divide-slate-800 dark:border-slate-800">
            {prefs.customCommunities.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {c.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {c.description && <p className="text-[11px] text-slate-500">{c.description}</p>}
                  {c.rssUrl && (
                    <p className="truncate text-[11px] text-slate-400">RSS: {c.rssUrl}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeCustomCommunity(c.id)}
                  aria-label="删除自定义书签"
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ManualSaveModal
        open={manualModalSource !== null}
        defaultSourceName={manualModalSource || '小黑盒'}
        onClose={() => setManualModalSource(null)}
      />
    </Layout>
  );
};
