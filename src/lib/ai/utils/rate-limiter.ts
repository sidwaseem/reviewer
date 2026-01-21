/**
 * Rate Limiter - Token bucket implementation for API rate limiting
 */

import type { RateLimitStatus } from "../types/ai-types";

/**
 * Rate limit configuration options for the limiter instance
 */
export interface LimiterOptions {
  requestsPerMinute: number;
  tokensPerMinute?: number;
  requestsPerHour?: number;
  requestsPerDay?: number;
  maxWait: number; // Maximum time to wait in ms
  burstLimit?: number; // Allow burst above rate limit
}

/**
 * Token bucket for rate limiting
 */
class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private readonly capacity: number;
  private readonly refillRate: number; // tokens per ms

  constructor(capacity: number, refillRatePerSecond: number) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRatePerSecond / 1000;
    this.lastRefill = Date.now();
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const tokensToAdd = elapsed * this.refillRate;

    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  tryAcquire(count: number = 1): boolean {
    this.refill();

    if (this.tokens >= count) {
      this.tokens -= count;
      return true;
    }

    return false;
  }

  getWaitTime(count: number = 1): number {
    this.refill();

    if (this.tokens >= count) {
      return 0;
    }

    const tokensNeeded = count - this.tokens;
    return Math.ceil(tokensNeeded / this.refillRate);
  }

  getRemaining(): number {
    this.refill();
    return Math.floor(this.tokens);
  }

  getResetTime(): number {
    const tokensNeeded = this.capacity - this.tokens;
    return Date.now() + Math.ceil(tokensNeeded / this.refillRate);
  }
}

/**
 * Rate limiter implementation
 */
export class RateLimiter {
  private buckets: Map<string, TokenBucket> = new Map();
  private config: LimiterOptions;
  private requestCounts: Map<
    string,
    { minute: number; hour: number; day: number; timestamps: number[] }
  > = new Map();

  constructor(config: LimiterOptions) {
    this.config = config;
  }

  /**
   * Get or create a token bucket for a key
   */
  private getOrCreateBucket(key: string): TokenBucket {
    let bucket = this.buckets.get(key);

    if (!bucket) {
      const capacity = this.config.burstLimit || this.config.requestsPerMinute;
      const refillRate = this.config.requestsPerMinute / 60;
      bucket = new TokenBucket(capacity, refillRate);
      this.buckets.set(key, bucket);
    }

    return bucket;
  }

  /**
   * Get or create request counts for a key
   */
  private getRequestCounts(key: string): {
    minute: number;
    hour: number;
    day: number;
    timestamps: number[];
  } {
    let counts = this.requestCounts.get(key);

    if (!counts) {
      counts = { minute: 0, hour: 0, day: 0, timestamps: [] };
      this.requestCounts.set(key, counts);
    }

    return counts;
  }

  /**
   * Update request counts and clean old timestamps
   */
  private updateCounts(key: string): void {
    const counts = this.getRequestCounts(key);
    const now = Date.now();

    // Clean old timestamps
    const oneMinuteAgo = now - 60000;
    const oneHourAgo = now - 3600000;
    const oneDayAgo = now - 86400000;

    counts.timestamps = counts.timestamps.filter((ts) => ts > oneDayAgo);

    counts.minute = counts.timestamps.filter((ts) => ts > oneMinuteAgo).length;
    counts.hour = counts.timestamps.filter((ts) => ts > oneHourAgo).length;
    counts.day = counts.timestamps.length;
  }

  /**
   * Check if request would exceed limits
   */
  private wouldExceedLimits(key: string): {
    exceeded: boolean;
    limitType?: string;
  } {
    this.updateCounts(key);
    const counts = this.getRequestCounts(key);

    if (counts.minute >= this.config.requestsPerMinute) {
      return { exceeded: true, limitType: "minute" };
    }

    if (
      this.config.requestsPerHour &&
      counts.hour >= this.config.requestsPerHour
    ) {
      return { exceeded: true, limitType: "hour" };
    }

    if (
      this.config.requestsPerDay &&
      counts.day >= this.config.requestsPerDay
    ) {
      return { exceeded: true, limitType: "day" };
    }

    return { exceeded: false };
  }

  /**
   * Acquire a rate limit slot, waiting if necessary
   */
  async acquire(key: string): Promise<void> {
    const bucket = this.getOrCreateBucket(key);

    // Check hard limits first
    const limitCheck = this.wouldExceedLimits(key);
    if (limitCheck.exceeded) {
      const waitTime = this.getWaitTimeForLimit(key, limitCheck.limitType!);

      if (waitTime > this.config.maxWait) {
        throw new RateLimitError(
          `Rate limit exceeded for ${key} (${limitCheck.limitType} limit)`,
          waitTime,
        );
      }

      await this.sleep(waitTime);
    }

    // Try to acquire from token bucket
    if (!bucket.tryAcquire()) {
      const waitTime = bucket.getWaitTime();

      if (waitTime > this.config.maxWait) {
        throw new RateLimitError(`Rate limit exceeded for ${key}`, waitTime);
      }

      await this.sleep(waitTime);

      // Try again after waiting
      if (!bucket.tryAcquire()) {
        throw new RateLimitError(
          `Rate limit exceeded for ${key} after waiting`,
          0,
        );
      }
    }

    // Record the request
    const counts = this.getRequestCounts(key);
    counts.timestamps.push(Date.now());
  }

  /**
   * Try to acquire without waiting
   */
  tryAcquire(key: string): boolean {
    const limitCheck = this.wouldExceedLimits(key);
    if (limitCheck.exceeded) {
      return false;
    }

    const bucket = this.getOrCreateBucket(key);
    if (!bucket.tryAcquire()) {
      return false;
    }

    const counts = this.getRequestCounts(key);
    counts.timestamps.push(Date.now());
    return true;
  }

  /**
   * Get current rate limit status
   */
  getStatus(key: string): RateLimitStatus {
    this.updateCounts(key);
    const bucket = this.getOrCreateBucket(key);
    const counts = this.getRequestCounts(key);

    const remaining = Math.min(
      bucket.getRemaining(),
      this.config.requestsPerMinute - counts.minute,
    );

    return {
      remaining: Math.max(0, remaining),
      limit: this.config.requestsPerMinute,
      resetAt: bucket.getResetTime(),
      isLimited: remaining <= 0,
    };
  }

  /**
   * Calculate wait time based on limit type
   */
  private getWaitTimeForLimit(key: string, limitType: string): number {
    const counts = this.getRequestCounts(key);
    const now = Date.now();

    switch (limitType) {
      case "minute": {
        const oldestInMinute = counts.timestamps
          .filter((ts) => ts > now - 60000)
          .sort((a, b) => a - b)[0];
        return oldestInMinute ? oldestInMinute + 60000 - now : 60000;
      }
      case "hour": {
        const oldestInHour = counts.timestamps
          .filter((ts) => ts > now - 3600000)
          .sort((a, b) => a - b)[0];
        return oldestInHour ? oldestInHour + 3600000 - now : 3600000;
      }
      case "day": {
        const oldestInDay = counts.timestamps
          .filter((ts) => ts > now - 86400000)
          .sort((a, b) => a - b)[0];
        return oldestInDay ? oldestInDay + 86400000 - now : 86400000;
      }
      default:
        return 60000;
    }
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Reset rate limits for a key
   */
  reset(key: string): void {
    this.buckets.delete(key);
    this.requestCounts.delete(key);
  }

  /**
   * Reset all rate limits
   */
  resetAll(): void {
    this.buckets.clear();
    this.requestCounts.clear();
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends Error {
  public readonly retryAfter: number;

  constructor(message: string, retryAfter: number) {
    super(message);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

/**
 * Create default rate limiter configurations
 */
export const DEFAULT_RATE_LIMIT_CONFIGS: Record<string, LimiterOptions> = {
  openai: {
    requestsPerMinute: 60,
    tokensPerMinute: 90000,
    requestsPerDay: 10000,
    maxWait: 30000,
    burstLimit: 10,
  },
  anthropic: {
    requestsPerMinute: 50,
    tokensPerMinute: 100000,
    requestsPerDay: 5000,
    maxWait: 30000,
    burstLimit: 8,
  },
  user: {
    requestsPerMinute: 10,
    requestsPerHour: 100,
    requestsPerDay: 500,
    maxWait: 60000,
  },
  ip: {
    requestsPerMinute: 20,
    requestsPerHour: 200,
    maxWait: 30000,
  },
};

/**
 * Create a rate limiter with default config for a provider
 */
export function createProviderRateLimiter(provider: string): RateLimiter {
  const config =
    DEFAULT_RATE_LIMIT_CONFIGS[provider] || DEFAULT_RATE_LIMIT_CONFIGS.user;
  return new RateLimiter(config);
}

/**
 * Composite rate limiter for multiple limit types
 */
export class CompositeRateLimiter {
  private limiters: Map<string, RateLimiter> = new Map();

  constructor(configs: Record<string, LimiterOptions>) {
    for (const [name, config] of Object.entries(configs)) {
      this.limiters.set(name, new RateLimiter(config));
    }
  }

  async acquire(keys: Record<string, string>): Promise<void> {
    // Check all limiters first
    for (const [limiterName, key] of Object.entries(keys)) {
      const limiter = this.limiters.get(limiterName);
      if (limiter) {
        await limiter.acquire(key);
      }
    }
  }

  getStatus(keys: Record<string, string>): Record<string, RateLimitStatus> {
    const statuses: Record<string, RateLimitStatus> = {};

    for (const [limiterName, key] of Object.entries(keys)) {
      const limiter = this.limiters.get(limiterName);
      if (limiter) {
        statuses[limiterName] = limiter.getStatus(key);
      }
    }

    return statuses;
  }
}
