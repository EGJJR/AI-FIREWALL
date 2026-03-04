import { buildApp } from './app';
import env from './config/env';
import { closeDatabase } from './database/connection';
import { closeRedis } from './utils/redis';

async function start() {
  try {
    const app = await buildApp();
    const port = parseInt(env.PORT, 10);

    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 SentinelLayer server listening on port ${port}`);
    console.log(`📊 Environment: ${env.NODE_ENV}`);
    console.log(`🔒 Health check: http://localhost:${port}/health`);
    
    // Check Redis status (async check after a brief delay for connection)
    setTimeout(async () => {
      const { isRedisAvailable } = await import('./utils/redis');
      if (isRedisAvailable()) {
        console.log('✅ Redis: Connected (distributed rate limiting enabled)');
      } else if (process.env.REDIS_URL) {
        console.log('⚠️  Redis: Connection pending or failed (will fallback to in-memory)');
      } else {
        console.log('ℹ️  Redis: Not configured (using in-memory rate limiting - single instance only)');
      }
    }, 1000);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
async function shutdown() {
  console.log('\n🛑 Shutting down gracefully...');
  closeDatabase();
  await closeRedis();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();

