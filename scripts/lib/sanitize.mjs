import crypto from 'node:crypto';

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'spm',
  'from',
  'source',
  'ref',
  'share_token',
  'share_id',
  'vd_source',
  'fbclid',
  'gclid',
]);

const ENTITY_MAP = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
  '&ldquo;': '“',
  '&rdquo;': '”',
};

export function decodeHtmlEntities(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp|mdash|ndash|hellip|ldquo|rdquo);/g, (m) => ENTITY_MAP[m] ?? m)
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

export function stripHtml(input) {
  if (!input || typeof input !== 'string') return '';
  const withoutScripts = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutScripts).replace(/\s+/g, ' ').trim();
}

/**
 * Produces a concise, copyright-respecting summary excerpt (never full article copy).
 */
export function makeExcerpt(rawText, maxLen = 200) {
  const clean = stripHtml(rawText);
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trim()}…`;
}

export function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.hash = '';
    let result = parsed.toString();
    if (result.endsWith('/') && parsed.pathname !== '/') {
      result = result.slice(0, -1);
    }
    return result;
  } catch {
    return '';
  }
}

export function createStableId(sourceId, rawId, normalizedUrl) {
  if (rawId !== undefined && rawId !== null && String(rawId).trim()) {
    const safeRaw = String(rawId).trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    return `${sourceId}_${safeRaw}`;
  }
  const hash = crypto.createHash('sha1').update(`${sourceId}:${normalizedUrl}`).digest('hex').slice(0, 14);
  return `${sourceId}_${hash}`;
}

export function toIsoTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'number') {
    // Handle Unix seconds vs milliseconds
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{10}$/.test(trimmed)) {
      return new Date(Number(trimmed) * 1000).toISOString();
    }
    if (/^\d{13}$/.test(trimmed)) {
      return new Date(Number(trimmed)).toISOString();
    }
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  return null;
}

export function safeNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
