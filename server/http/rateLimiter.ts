export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

/**
 * Bounded sliding-window in-memory rate limiter with deterministic eviction
 * to prevent unbounded memory growth under burst traffic.
 */
export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxTrackedClients: number;
  private readonly hits = new Map<string, number[]>();

  constructor(options: {
    maxRequests: number;
    windowMs: number;
    maxTrackedClients?: number;
  }) {
    this.maxRequests = Math.max(1, options.maxRequests);
    this.windowMs = Math.max(1000, options.windowMs);
    this.maxTrackedClients = Math.max(100, options.maxTrackedClients ?? 2000);
  }

  public check(clientKey: string, now = Date.now()): RateLimitResult {
    const windowStart = now - this.windowMs;
    const existing = this.hits.get(clientKey);
    const active = existing
      ? existing.filter((ts) => ts > windowStart)
      : [];

    if (active.length >= this.maxRequests) {
      this.hits.set(clientKey, active);
      const oldestTs = active[0] ?? now;
      const retryAfterMs = Math.max(1000, oldestTs + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(now);
    // Refresh insertion order for bounded LRU cleanup
    this.hits.delete(clientKey);
    this.hits.set(clientKey, active);
    this.evictIfNeeded(windowStart);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }

  private evictIfNeeded(windowStart: number): void {
    if (this.hits.size <= this.maxTrackedClients) return;

    for (const [key, timestamps] of this.hits.entries()) {
      if (this.hits.size <= this.maxTrackedClients) break;
      const latest = timestamps[timestamps.length - 1] ?? 0;
      if (latest <= windowStart || this.hits.size > this.maxTrackedClients) {
        this.hits.delete(key);
      }
    }
  }
}
