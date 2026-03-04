// Redis client utility with connection pooling and error handling
import Redis, { RedisOptions } from 'ioredis';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (redisClient) {
    return redisClient;
  }

  // Only create Redis client if REDIS_URL is provided
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return null; // Redis is optional - fallback to in-memory
  }

  try {
    const options: RedisOptions = {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      reconnectOnError: (err) => {
        const targetError = 'READONLY';
        if (err.message.includes(targetError)) {
          return true; // Reconnect on READONLY error
        }
        return false;
      },
      enableReadyCheck: true,
      lazyConnect: true,
    };

    redisClient = new Redis(redisUrl, options);

    redisClient.on('error', (err) => {
      console.warn('Redis connection error (falling back to in-memory):', err.message);
      // Don't throw - allow fallback to in-memory
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected');
    });

    redisClient.on('ready', () => {
      console.log('✅ Redis ready');
    });

    // Connect lazily
    redisClient.connect().catch((err) => {
      console.warn('Redis connection failed (falling back to in-memory):', err.message);
      redisClient = null;
    });

    return redisClient;
  } catch (error: any) {
    console.warn('Failed to initialize Redis (falling back to in-memory):', error.message);
    return null;
  }
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

export function isRedisAvailable(): boolean {
  return redisClient !== null && (redisClient.status === 'ready' || redisClient.status === 'connect');
}

