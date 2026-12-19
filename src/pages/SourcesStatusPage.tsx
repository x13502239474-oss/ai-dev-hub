import React from 'react';
import { Activity, ExternalLink, RefreshCw } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import { formatLocalDateTime, formatRelativeTime, getTierMeta } from '@/utils/format';

export const SourcesStatusPage: React.FC = () => {
  const { dataset, refreshing, refreshData, isOffline } = useApp();
  const sources = dataset?.sourcesPayload.sources || [];
  const statusPayload = dataset?.sourceStatusPayload;

  const counts = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
  };
  for (const s of sources) {
    const t = (statusPayload?.statuses[s.id]?.effectiveTier || s.tier) as keyof typeof counts;
    if (counts[t] !== undefined) counts[t]++;
  }

  return (
    <Layout showRightRail={false}>
      <div className="mb-4 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">数据源接入状态与采集日志</h1>
          </div>
          <button
            type="button"
            disabled={refreshing || isOffline}
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            重新加载已发布数据
          </button>
        </div>

        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          最近一次采集运行：{formatLocalDateTime(statusPayload?.lastRunAt)}（{formatRelativeTime(statusPayload?.lastRunAt)}）。
          点击上方按钮仅重新加载 GitHub Pages 上已发布的静态 JSON 快照，不会在浏览器端直接触发 GitHub Actions 后台采集。
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="text-emerald-700 dark:text-emerald-300 font-semibold">A 类 · 已自动接入</div>
            <div className="mt-0.5 text-lg font-bold">{counts.A}</div>
          </div>
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 dark:border-sky-900/50 dark:bg-sky-950/30">
            <div className="text-sky-700 dark:text-sky-300 font-semibold">B 类 · 有限接入</div>
            <div className="mt-0.5 text-lg font-bold">{counts.B}</div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="text-amber-700 dark:text-amber-300 font-semibold">C 类 · 手动访问</div>
            <div className="mt-0.5 text-lg font-bold">{counts.C}</div>
          </div>
          <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 dark:border-rose-900/50 dark:bg-rose-950/30">
            <div className="text-rose-700 dark:text-rose-300 font-semibold">D 类 · 暂时不可用</div>
            <div className="mt-0.5 text-lg font-bold">{counts.D}</div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {sources.map((src) => {
          const st = statusPayload?.statuses[src.id];
          const effectiveTier = st?.effectiveTier || src.tier;
          const tierMeta = getTierMeta(effectiveTier);
          return (
            <div
              key={src.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{src.name}</span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${tierMeta.className}`}>
                    {tierMeta.label}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {src.enabled ? '自动采集已启用' : '自动采集未启用'}
                  </span>
                </div>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400"
                >
                  {src.url}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3 dark:text-slate-400">
                <div>接入方式：{src.method}</div>
                <div>最近成功更新：{formatLocalDateTime(st?.lastSuccessAt)}</div>
                <div>
                  最近采集入库：{st ? `${st.acceptedCount} 条（原始拉取 ${st.fetchedRawCount} 条）` : '—'}
                </div>
              </div>

              {st?.lastError && (
                <div className="mt-2 rounded bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  最近状态说明：{st.lastError}
                </div>
              )}

              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">说明：{src.notes}</p>
            </div>
          );
        })}
      </div>
    </Layout>
  );
};
