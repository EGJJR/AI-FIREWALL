// Redis-based distributed rate limiter
// Falls back to in-memory if Redis is unavailable
import { FastifyRequest, FastifyReply } from 'fastify';
import { Company } from '../types';
import { getRedisClient, isRedisAvailable } from '../utils/redis';

export class RedisRateLimiter {
  /**
   * Check rate limit using Redis (distributed) or fallback to in-memory
   */
  async checkLimit(company: Company, _request: FastifyRequest, reply: FastifyReply): Promise<boolean> {
    const redis = getRedisClient();
    const window = company.rateLimitWindow || 60000;
    const max = company.rateLimitMax || 100;
    const key = `rate_limit:${company.id}`;
    const now = Date.now();
    const windowSeconds = Math.ceil(window / 1000);

    // Try Redis first (for distributed rate limiting)
    if (redis && isRedisAvailable()) {
      try {
        // Use Redis INCR with expiration for atomic rate limiting
        const count = await redis.incr(key);
        
        // Set expiration on first request
        if (count === 1) {
          await redis.expire(key, windowSeconds);
        }

        // Check if limit exceeded
        if (count > max) {
          const ttl = await redis.ttl(key);
          reply.status(429).send({
            error: {
              type: 'rate_limit_exceeded',
              message: `Rate limit exceeded. Maximum ${max} requests per ${windowSeconds}s`,
              retryAfter: ttl > 0 ? ttl : windowSeconds,
            },
          });
          return false;
        }

        return true;
      } catch (error: any) {
        // Redis error - fallback to in-memory
        console.warn('Redis rate limit error, falling back to in-memory:', error.message);
        return this.fallbackCheckLimit(company, reply, window, max, now);
      }
    }

    // Fallback to in-memory (single instance only)
    return this.fallbackCheckLimit(company, reply, window, max, now);
  }

  /**
   * In-memory fallback (single instance only)
   */
  private static inMemoryCache: Map<string, { count: number; resetAt: number }> = new Map();

  private fallbackCheckLimit(
    company: Company,
    reply: FastifyReply,
    window: number,
    max: number,
    now: number
  ): boolean {
    const key = `rate_limit:${company.id}`;
    let entry = RedisRateLimiter.inMemoryCache.get(key);

    // Reset if window expired
    if (!entry || entry.resetAt < now) {
      entry = {
        count: 0,
        resetAt: now + window,
      };
    }

    entry.count++;

    if (entry.count > max) {
      reply.status(429).send({
        error: {
          type: 'rate_limit_exceeded',
          message: `Rate limit exceeded. Maximum ${max} requests per ${Math.floor(window / 1000)}s`,
          retryAfter: Math.ceil((entry.resetAt - now) / 1000),
        },
      });
      return false;
    }

    RedisRateLimiter.inMemoryCache.set(key, entry);
    return true;
  }

  /**
   * Cleanup expired in-memory entries (called periodically)
   */
  static cleanupInMemoryCache(): void {
    const now = Date.now();
    for (const [key, entry] of RedisRateLimiter.inMemoryCache.entries()) {
      if (entry.resetAt < now) {
        RedisRateLimiter.inMemoryCache.delete(key);
      }
    }
  }
}

// Cleanup in-memory cache every minute (only used as fallback)
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    RedisRateLimiter.cleanupInMemoryCache();
  }, 60000);
}




