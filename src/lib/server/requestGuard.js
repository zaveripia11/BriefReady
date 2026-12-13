const buckets = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 8;

export function checkRequest(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const current = buckets.get(key);
  if (!current || now - current.startedAt > WINDOW_MS) {
    buckets.set(key, { startedAt: now, count: 1 });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((WINDOW_MS - (now - current.startedAt)) / 1000)) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function validateRequestText(text) {
  if (typeof text !== 'string' || !text.trim()) return 'Please paste a client request before analysing.';
  if (text.length > 10000) return 'Please keep the request under 10,000 characters.';
  return null;
}
