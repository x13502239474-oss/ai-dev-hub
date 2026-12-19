import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, ExternalLink, Newspaper } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import type { DigestPostRef } from '@/types';
import { formatCompactNumber, formatRelativeTime } from '@/utils/format';

const DigestSectionList: React.FC<{ title: string; items: DigestPostRef[] }> = ({ title, items }) => (
  <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
    {items.length === 0 ? (
      <p className="text-xs text-slate-400">本期在该板块中暂无符合条件的真实新增帖子，绝不编造补齐。</p>
    ) : (
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {items.map((item) => (
          <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/post/${encodeURIComponent(item.id)}`}
                className="text-sm font-medium leading-snug text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
              >
                {item.title}
              </Link>
              <a
                href={item.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 p-1 text-slate-400 hover:text-blue-600"
                title="前往原社区"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            {item.summary && (
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.summary}</p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span>{item.sourceName}</span>
              {item.author && <span>· {item.author}</span>}
              <span>· {formatRelativeTime(item.publishedAt)}</span>
              {typeof item.likes === 'number' && <span>· 赞 {formatCompactNumber(item.likes)}</span>}
              {typeof item.replies === 'number' && <span>· 评 {formatCompactNumber(item.replies)}</span>}
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
);

export const DigestPage: React.FC = () => {
  const { dataset } = useApp();
  const digests = dataset?.digestPayload.digests || [];
  const [selectedDate, setSelectedDate] = useState(digests[0]?.date || '');

  const active = digests.find((d) => d.date === selectedDate) || digests[0];

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">每日开发者简报</h1>
          </div>

          {digests.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={active?.date || ''}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="选择简报日期"
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {digests.map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.date}（最近 30 天归档）
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {active && (
          <div className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <p>
              统计窗口：{active.windowLabel} · 参与汇总 {active.stats.totalPostsEvaluated} 条真实帖子（覆盖{' '}
              {active.stats.sourcesCount} 个社区）
            </p>
            <p className="text-slate-500">基于本地规则排序与模板自动生成，不依赖付费大模型 API。</p>
            {active.insufficientData && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{active.notice}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {!active ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          暂无简报记录，请先运行采集任务生成今日简报。
        </div>
      ) : (
        <div className="space-y-3">
          <DigestSectionList title="1. 今日热门讨论" items={active.sections.hotDiscussions} />
          <DigestSectionList title="2. 今日 AI 编程工具动态" items={active.sections.toolUpdates} />
          <DigestSectionList title="3. 今日大模型讨论" items={active.sections.modelDiscussions} />
          <DigestSectionList title="4. 今日开发实战" items={active.sections.devPractices} />

          <section className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">5. 今日开源项目</h2>
              <Link to="/projects" className="text-xs text-blue-600 hover:underline dark:text-blue-400">
                全部项目 →
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {active.sections.openSourceProjects.map((proj) => (
                <div key={proj.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={proj.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {proj.name}
                    </a>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {proj.latestVersion && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {proj.latestVersion}
                        </span>
                      )}
                      {typeof proj.stars === 'number' && <span>★ {formatCompactNumber(proj.stars)}</span>}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{proj.description}</p>
                </div>
              ))}
            </div>
          </section>

          <DigestSectionList title="6. 今日值得阅读的帖子" items={active.sections.worthReading} />
        </div>
      )}
    </Layout>
  );
};
