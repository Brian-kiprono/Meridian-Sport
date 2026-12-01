interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class MemoryTtlCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    // Bound cache size to prevent unbounded memory growth
    if (this.store.size > 500) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  async dedupe<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<{ data: T; cacheHit: boolean }> {
    const cached = this.get<T>(key);
    if (cached !== null) {
      return { data: cached, cacheHit: true };
    }

    const existing = this.inflight.get(key) as Promise<T> | undefined;
    if (existing) {
      const data = await existing;
      return { data, cacheHit: true };
    }

    const promise = loader()
      .then((result) => {
        this.set(key, result, ttlMs);
        this.inflight.delete(key);
        return result;
      })
      .catch((err) => {
        this.inflight.delete(key);
        throw err;
      });

    this.inflight.set(key, promise);
    const data = await promise;
    return { data, cacheHit: false };
  }
}

interface RateBucket {
  count: number;
  resetAt: number;
}

class SlidingWindowLimiter {
  private buckets = new Map<string, RateBucket>();

  allow(key: string, maxRequests = 120, windowMs = 60_000): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      const next = { count: 1, resetAt: now + windowMs };
      if (this.buckets.size > 1000) {
        const firstKey = this.buckets.keys().next().value;
        if (firstKey) this.buckets.delete(firstKey);
      }
      this.buckets.set(key, next);
      return { allowed: true, remaining: maxRequests - 1, resetAt: next.resetAt };
    }

    if (bucket.count >= maxRequests) {
      return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
    }

    bucket.count += 1;
    return { allowed: true, remaining: maxRequests - bucket.count, resetAt: bucket.resetAt };
  }
}

export const sharedCache = new MemoryTtlCache();
export const apiRateLimiter = new SlidingWindowLimiter();
