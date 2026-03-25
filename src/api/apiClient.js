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
  if (process.env.REACT_APP_USE_DEV_PROXY === '1') {
    return '';
  }

  const u = process.env.REACT_APP_API_BASE_URL;
  return u ? u.replace(/\/$/, '') : '';
}

function getAuthToken() {
  return process.env.REACT_APP_API_TOKEN;
}

function buildUrl(path, query) {
  const base = getBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(base ? `${base}${normalizedPath}` : normalizedPath, window.location.origin);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value);
      }
    });
  }

  return url.toString();
}

/**
 * Production JSON client
 * - Timeout
 * - Logging
 * - Auth
 * - Error handling
 */
export async function requestJson(path, options = {}) {
  const {
    method = 'GET',
    query,
    body,
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    auth = true,
  } = options;

  const url = buildUrl(path, query);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const finalHeaders = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(auth && { Authorization: `Bearer ${getAuthToken()}` }),
    ...headers,
  };

  logger.info('api', 'request', {
    method,
    url,
    body,
  });

  try {
    const res = await fetch(url, {
      method,
      body: body ? JSON.stringify(body) : undefined,
      headers: finalHeaders,
      signal: controller.signal,
    });

    window.clearTimeout(timeoutId);

    let data = null;
    const text = await res.text();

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

      logger.error('api', 'response_error', {
        url,
        method,
        status: res.status,
        data,
      });

      throw err;
    }

    logger.info('api', 'response_ok', {
      url,
      method,
      status: res.status,
    });

    return data;
  } catch (e) {
    window.clearTimeout(timeoutId);

    if (e.name === 'AbortError') {
      const err = new ApiError('Request timeout', 0, null);

      logger.error('api', 'timeout', { url, method });

      throw err;
    }

    if (e instanceof ApiError) throw e;

    logger.error('api', 'network_or_parse', {
      url,
      method,
      message: e.message,
    });

    throw e;
  }
}
