import { logger } from '../utils/logger';

const DEFAULT_TIMEOUT_MS = 30000;

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

function getBaseUrl() {
  if (process.env.REACT_APP_USE_DEV_PROXY === '1') return '';
  const u = process.env.REACT_APP_API_BASE_URL;
  if (!u) return '';
  return u.replace(/\/$/, '');
}

/**
 * JSON REST client with timeout, logging, and error wrapping.
 */
export async function requestJson(path, options = {}) {
  const base = getBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = base ? `${base}${normalizedPath}` : normalizedPath;
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...init } = options;
  const controller = new AbortController();
  const t = window.setTimeout(() => controller.abort(), timeoutMs);

  logger.info('api', 'request', { method: init.method || 'GET', url });

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });
    window.clearTimeout(t);

    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      const err = new ApiError(
        data?.message || res.statusText || 'Request failed',
        res.status,
        data
      );
      logger.error('api', 'response_error', { url, status: res.status, data });
      throw err;
    }

    logger.info('api', 'response_ok', { url, status: res.status });
    return data;
  } catch (e) {
    window.clearTimeout(t);
    if (e.name === 'AbortError') {
      const err = new ApiError('Request timeout', 0, null);
      logger.error('api', 'timeout', { url });
      throw err;
    }
    if (e instanceof ApiError) throw e;
    logger.error('api', 'network_or_parse', { url, message: e.message });
    throw e;
  }
}
