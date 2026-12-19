import React, { useState } from 'react';
import { Ban, Heart, Plus, X } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';

export const FollowsPage: React.FC = () => {
  const {
    dataset,
    prefs,
    updatePrefs,
    toggleFollow,
    addBlockItem,
    removeBlockItem,
  } = useApp();

  const [kwInput, setKwInput] = useState('');
  const [blockKwInput, setBlockKwInput] = useState('');
  const [blockAuthorInput, setBlockAuthorInput] = useState('');

  const tools = dataset?.tools || [];
  const models = dataset?.models || [];
  const communitySources = (dataset?.sourcesPayload.sources || []).filter(
    (s) => s.contentType === 'community'
  );

  return (
    <Layout>
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">关注与屏蔽管理</h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            所有关注与屏蔽规则均保存在本机浏览器中，无需注册账号，实时作用于「首页 → 关注」与全局帖子流。
          </p>
        </div>

        {/* Followed Tools */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2.5 text-sm font-bold">关注的 AI 编程工具</h2>
          <div className="flex flex-wrap gap-1.5">
            {tools.map((t) => {
              const active = prefs.followedTools.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleFollow('followedTools', t.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t.shortName}
                </button>
              );
            })}
          </div>
        </section>

        {/* Followed Models */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2.5 text-sm font-bold">关注的大模型</h2>
          <div className="flex flex-wrap gap-1.5">
            {models.map((m) => {
              const active = prefs.followedModels.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleFollow('followedModels', m.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Followed Keywords */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2.5 text-sm font-bold">关注的关键词</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!kwInput.trim()) return;
              if (!prefs.followedKeywords.includes(kwInput.trim())) {
                toggleFollow('followedKeywords', kwInput.trim());
              }
              setKwInput('');
            }}
            className="mb-3 flex gap-2"
          >
            <input
              type="text"
              value={kwInput}
              onChange={(e) => setKwInput(e.target.value)}
              placeholder="输入关键词，例如：Vibe Coding、免费额度、Skills…"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 添加
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {prefs.followedKeywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
              >
                {kw}
                <button
                  type="button"
                  onClick={() => toggleFollow('followedKeywords', kw)}
                  aria-label={`取消关注 ${kw}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </section>

        {/* Followed & Blocked Sources */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2.5 text-sm font-bold">关注的社区平台</h2>
          <div className="flex flex-wrap gap-1.5">
            {communitySources.map((s) => {
              const active = prefs.followedSources.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleFollow('followedSources', s.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    active
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Blocking Section */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <Ban className="h-4 w-4 text-rose-600" />
            <h2 className="text-sm font-bold">内容屏蔽与噪声过滤</h2>
          </div>

          <div className="mb-4 space-y-2 text-xs">
            <label className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
              <span>自动过滤营销、卖课、引流广告内容</span>
              <input
                type="checkbox"
                checked={prefs.filterMarketing}
                onChange={(e) => updatePrefs({ filterMarketing: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
              <span>自动过滤纯招聘、猎头与内推帖子</span>
              <input
                type="checkbox"
                checked={prefs.filterJobs}
                onChange={(e) => updatePrefs({ filterJobs: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          </div>

          {/* Block Sources */}
          <div className="mb-4">
            <div className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              屏蔽指定平台（屏蔽后不在信息流中展示）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {communitySources
                .filter((s) => s.enabled)
                .map((s) => {
                  const blocked = prefs.blockedSources.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        blocked
                          ? removeBlockItem('blockedSources', s.id)
                          : addBlockItem('blockedSources', s.id)
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs ${
                        blocked
                          ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {blocked ? `已屏蔽：${s.shortName}` : s.shortName}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Block Keywords */}
          <div className="mb-4">
            <div className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">屏蔽关键词</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addBlockItem('blockedKeywords', blockKwInput);
                setBlockKwInput('');
              }}
              className="mb-2 flex gap-2"
            >
              <input
                type="text"
                value={blockKwInput}
                onChange={(e) => setBlockKwInput(e.target.value)}
                placeholder="输入不希望看到的关键词…"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
              >
                屏蔽
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {prefs.blockedKeywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  {kw}
                  <button type="button" onClick={() => removeBlockItem('blockedKeywords', kw)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Block Authors */}
          <div>
            <div className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">屏蔽指定作者</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addBlockItem('blockedAuthors', blockAuthorInput);
                setBlockAuthorInput('');
              }}
              className="mb-2 flex gap-2"
            >
              <input
                type="text"
                value={blockAuthorInput}
                onChange={(e) => setBlockAuthorInput(e.target.value)}
                placeholder="输入要屏蔽的作者昵称…"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
              >
                屏蔽
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {prefs.blockedAuthors.map((a) => (
                <span
                  key={a}
                  className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  {a}
                  <button type="button" onClick={() => removeBlockItem('blockedAuthors', a)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};
