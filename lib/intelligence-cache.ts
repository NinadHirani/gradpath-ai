type CacheEntry = {
  data: unknown;
  expiresAt: number;
};

const cache = new Map<string, CacheEntry>();

function buildKey(userId: string, key: string): string {
  return `${userId}:${key}`;
}

export function getCached<T>(userId: string, key: string): T | null {
  const cacheKey = buildKey(userId, key);
  const entry = cache.get(cacheKey);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    cache.delete(cacheKey);
    return null;
  }

  return entry.data as T;
}

export function setCached(userId: string, key: string, data: unknown, ttlMs: number): void {
  cache.set(buildKey(userId, key), {
    data,
    expiresAt: Date.now() + ttlMs,
  });
}

export function invalidateCache(userId: string, key?: string): void {
  if (key) {
    cache.delete(buildKey(userId, key));
    return;
  }

  const prefix = `${userId}:`;
  for (const k of cache.keys()) {
    if (k.startsWith(prefix)) {
      cache.delete(k);
    }
  }
}

export function hasInsightBeenShown(userId: string, sessionId: string, insightType: string): boolean {
  return getCached<boolean>(userId, `insight:${sessionId}:${insightType}`) === true;
}

export function markInsightShown(userId: string, sessionId: string, insightType: string): void {
  // Session-scoped memory window.
  setCached(userId, `insight:${sessionId}:${insightType}`, true, 2 * 60 * 60 * 1000);
}
