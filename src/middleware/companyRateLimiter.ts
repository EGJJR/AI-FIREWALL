// CompanyRateLimiter - Uses Redis for distributed rate limiting with in-memory fallback
import { RedisRateLimiter } from './redisRateLimiter';

/**
 * CompanyRateLimiter - Wrapper that uses RedisRateLimiter
 * Maintains backward compatibility while adding Redis support
 */
export class CompanyRateLimiter extends RedisRateLimiter {
  // All functionality is now in RedisRateLimiter
  // This class exists for backward compatibility
}

