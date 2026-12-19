/**
 * Safe HTTP fetch helper with timeout, polite headers, limited retries,
 * exponential backoff, and strict refusal to bypass 403/429/CAPTCHA blocks.
 */

const DEFAULT_HEADERS = {
  'User-Agent': 'AI-Dev-Hub-Aggregator/1.0 (+https://github.com/ai-dev-hub)',
  'Accept': 'application/json, application/xml, text/xml, application/rss+xml, application/atom+xml;q=0.9, */*;q=0.5',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

const BLOCK_PATTERNS = [
  /cf-challenge/i,
  /Just a moment\.\.\./i,
  /Attention Required! \| Cloudflare/i,
  /安全验证/,
  /人机验证/,
  /Access Denied/i,
  /window\.__noxExpire/i,
];

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(url, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body,
    timeoutMs = 12000,
    maxRetries = 2,
    baseDelayMs = 800,
    expectJson = false,
  } = options;

  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const mergedHeaders = { ...DEFAULT_HEADERS, ...headers };
      if (body && !mergedHeaders['Content-Type']) {
        mergedHeaders['Content-Type'] = 'application/json';
      }

      const response = await fetch(url, {
        method,
        headers: mergedHeaders,
        body,
        signal: controller.signal,
        redirect: 'follow',
      });

      const text = await response.text();
      clearTimeout(timer);

      // Respect platform access restrictions: never attempt to bypass 401/403/429/521
      if ([401, 403, 404, 429, 521].includes(response.status)) {
        const err = new Error(`HTTP ${response.status} (${response.statusText || 'Restricted'})`);
        err.status = response.status;
        err.noRetry = true;
        throw err;
      }

      if (!response.ok) {
        const err = new Error(`HTTP ${response.status}`);
        err.status = response.status;
        throw err;
      }

      const headSample = text.slice(0, 3000);
      if (BLOCK_PATTERNS.some((re) => re.test(headSample))) {
        const err = new Error('遇到平台访问限制或安全验证，已停止采集');
        err.noRetry = true;
        throw err;
      }

      if (expectJson) {
        try {
          return JSON.parse(text);
        } catch {
          const err = new Error('响应不是有效 JSON');
          err.noRetry = true;
          throw err;
        }
      }

      return text;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (err?.noRetry || attempt >= maxRetries) {
        break;
      }
      const delay = baseDelayMs * Math.pow(2, attempt);
      await sleep(delay);
    }
  }

  throw lastError || new Error('请求失败');
}
