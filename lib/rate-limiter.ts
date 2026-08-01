/**
 * Shared in-memory rate limiter for API routes.
 *
 * Usage:
 *   import { createRateLimiter } from "@/lib/rate-limiter";
 *   const limiter = createRateLimiter({ maxRequests: 10, windowMs: 120_000 });
 *
 *   // In your route handler:
 *   const rl = limiter.check(userId);
 *   if (!rl.allowed) {
 *     return NextResponse.json(
 *       { error: "Too many requests. Try again later." },
 *       { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
 *     );
 *   }
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitConfig {
  /** Maximum number of requests allowed within the window. */
  maxRequests: number;
  /** Window duration in milliseconds. */
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the window resets (only meaningful when allowed=false). */
  retryAfterSecs: number;
  /** How many requests have been used in the current window. */
  used: number;
  /** How many requests remain in the current window. */
  remaining: number;
}

export function createRateLimiter(config: RateLimitConfig) {
  const map = new Map<string, RateLimitEntry>();

  // Periodic cleanup to prevent memory leaks on long-running servers.
  // Runs every 5 minutes, removes expired entries.
  const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
  let lastCleanup = Date.now();

  function cleanup() {
    const now = Date.now();
    if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
    lastCleanup = now;
    for (const [key, entry] of map) {
      if (now > entry.resetAt) {
        map.delete(key);
      }
    }
  }

  function check(key: string): RateLimitResult {
    cleanup();

    const now = Date.now();
    const entry = map.get(key);

    // No entry or window expired → start fresh
    if (!entry || now > entry.resetAt) {
      map.set(key, { count: 1, resetAt: now + config.windowMs });
      return {
        allowed: true,
        retryAfterSecs: 0,
        used: 1,
        remaining: config.maxRequests - 1,
      };
    }

    // Window still active — check limit
    if (entry.count >= config.maxRequests) {
      return {
        allowed: false,
        retryAfterSecs: Math.ceil((entry.resetAt - now) / 1000),
        used: entry.count,
        remaining: 0,
      };
    }

    // Under limit — increment
    entry.count++;
    return {
      allowed: true,
      retryAfterSecs: 0,
      used: entry.count,
      remaining: config.maxRequests - entry.count,
    };
  }

  return { check };
}
