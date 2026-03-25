/**
 * Structured local logging for API activity, UI actions, and errors.
 * Writes JSON lines to the console and keeps an in-memory ring buffer for debugging.
 */

const MAX_ENTRIES = 800;
const ring = [];

function push(entry) {
  ring.push(entry);
  if (ring.length > MAX_ENTRIES) ring.shift();
}

function format(level, category, message, data) {
  return {
    ts: new Date().toISOString(),
    level,
    category,
    message,
    data: data ?? null,
  };
}

export function getLogRing() {
  return ring.slice();
}

export const logger = {
  info(category, message, data) {
    const e = format('info', category, message, data);
    push(e);
    // eslint-disable-next-line no-console
    console.info('[app]', JSON.stringify(e));
  },
  warn(category, message, data) {
    const e = format('warn', category, message, data);
    push(e);
    console.warn('[app]', JSON.stringify(e));
  },
  error(category, message, data) {
    const e = format('error', category, message, data);
    push(e);
    console.error('[app]', JSON.stringify(e));
  },
  userAction(action, payload) {
    this.info('user', action, payload);
  },
};
