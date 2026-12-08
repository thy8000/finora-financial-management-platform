type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

const globalForRateLimit = globalThis as unknown as {
  finoraRateLimit: Map<string, Bucket> | undefined;
};

const buckets = globalForRateLimit.finoraRateLimit ?? new Map<string, Bucket>();
globalForRateLimit.finoraRateLimit = buckets;

/**
 * Rate limiting em memória para desenvolvimento e instância única.
 * Em produção com múltiplas instâncias, trocar por Redis/Upstash.
 */
export function checkRateLimit(
  key: string,
  { limit, windowMs }: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });

    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterMs: 0,
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: current.resetAt - now,
    };
  }

  current.count += 1;

  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterMs: 0,
  };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
