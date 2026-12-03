/**
 * Rate limiting for AI generation endpoints.
 *
 * Two implementations:
 * - MemoryRateLimiter: fixed-window in-memory store (prototype / single instance).
 * - RedisRateLimiter: fixed-window distributed store via Upstash REST (production).
 *
 * The factory selects the distributed implementation when Upstash Redis REST
 * credentials are configured; otherwise it falls back to memory.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface FixedWindowEntry {
  count: number;
  resetAt: number;
}

export interface RateLimiter {
  check(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}

interface Store {
  get(key: string, now: number): FixedWindowEntry | null;
  set(key: string, entry: FixedWindowEntry): void;
}

class MemoryStore implements Store {
  private readonly entries = new Map<string, FixedWindowEntry>();

  get(key: string, now: number): FixedWindowEntry | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (now >= entry.resetAt) {
      this.entries.delete(key);
      return null;
    }
    return entry;
  }

  set(key: string, entry: FixedWindowEntry): void {
    this.entries.set(key, entry);
  }
}

class MemoryRateLimiter implements RateLimiter {
  private readonly store = new MemoryStore();

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const entry = this.store.get(key, now);
    if (!entry) {
      const resetAt = now + windowMs;
      this.store.set(key, { count: 1, resetAt });
      return { allowed: true, remaining: limit - 1, resetAt };
    }
    if (entry.count >= limit) {
      return { allowed: false, remaining: 0, resetAt: entry.resetAt };
    }
    const updated = { count: entry.count + 1, resetAt: entry.resetAt };
    this.store.set(key, updated);
    return { allowed: true, remaining: limit - updated.count, resetAt: updated.resetAt };
  }
}

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

class RedisRateLimiter implements RateLimiter {
  private readonly baseUrl = redisUrl;
  private readonly token = redisToken;

  private async redisCommand(command: string, ...args: (string | number)[]): Promise<string> {
    const response = await fetch(`${this.baseUrl}/${command}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify([command, ...args]),
    });
    if (!response.ok) {
      throw new Error(`Redis rate-limit command failed: ${response.status}`);
    }
    const data = await response.json();
    return typeof data === "string" ? data : String(data);
  }

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const windowKey = `${key}:${windowStart}`;
    const countStr = await this.redisCommand("INCR", windowKey);
    const count = Number(countStr);
    if (count === 1) {
      await this.redisCommand("EXPIRE", windowKey, windowMs);
    }
    const resetAt = windowStart + windowMs;
    const allowed = count <= limit;
    return {
      allowed,
      remaining: allowed ? Math.max(0, limit - count) : 0,
      resetAt,
    };
  }
}

export function createRateLimiter(): RateLimiter {
  if (redisUrl && redisToken) {
    return new RedisRateLimiter();
  }
  return new MemoryRateLimiter();
}

// Prototype-friendly synchronous in-memory limiter (used by unit tests).
const prototypeStore = new Map<string, FixedWindowEntry>();

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const entry = prototypeStore.get(key) ?? null;
  if (!entry || now >= entry.resetAt) {
    const resetAt = now + windowMs;
    prototypeStore.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }
  const updated = { count: entry.count + 1, resetAt: entry.resetAt };
  prototypeStore.set(key, updated);
  return { allowed: true, remaining: limit - updated.count, resetAt: updated.resetAt };
}

export function resetRateLimit(key: string): void {
  prototypeStore.delete(key);
}

/**
 * Returns the client identifier used for rate limiting. Prefers standard proxy
 * headers (Vercel / CDN / reverse-proxy), then forwarded-for, then a placeholder.
 */
export function getClientKey(req: {
  headers: { get(name: string): string | null };
}): string {
  const cfConnectingIp = req.headers.get("cf-connecting-ip");
  const realIp = req.headers.get("x-real-ip");
  const forwarded = req.headers.get("x-forwarded-for");
  const clientIp =
    forwarded?.split(",")[0]?.trim() || cfConnectingIp?.trim() || realIp?.trim() || "unknown";
  return clientIp;
}
