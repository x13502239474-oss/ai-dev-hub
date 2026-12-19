export function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return '未知时间';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '未知时间';

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return formatLocalDateTime(isoString);

  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return '刚刚';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} 分钟前`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} 小时前`;
  const day = Math.floor(hr / 24);
  if (day === 1) return '昨天';
  if (day < 7) return `${day} 天前`;

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatLocalDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '暂无记录';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '暂无记录';
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatCompactNumber(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '';
  if (val >= 10000) return `${(val / 10000).toFixed(1)}w`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
  return String(val);
}

export function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isDataStale(isoString: string | null | undefined, maxHours = 12): boolean {
  if (!isoString) return true;
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > maxHours * 3600 * 1000;
}

export function getTierMeta(tier: string): { label: string; className: string } {
  switch (tier) {
    case 'A':
      return {
        label: 'A 类 · 已自动接入',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
      };
    case 'B':
      return {
        label: 'B 类 · 有限接入',
        className: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
      };
    case 'C':
      return {
        label: 'C 类 · 手动访问',
        className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
      };
    default:
      return {
        label: 'D 类 · 暂时不可用',
        className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
      };
  }
}

export const CATEGORY_LABELS: Record<string, string> = {
  'ai-coding': 'AI 编程',
  'ai-tools': '编程工具',
  'tool-experience': '工具体验',
  'llm-models': '大模型',
  'ai-agent': 'AI Agent',
  'indie-dev': '独立开发',
  'open-source': '开源项目',
  'dev-practice': '开发实战',
};
