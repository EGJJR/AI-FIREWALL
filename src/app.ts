import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { readFileSync } from 'fs';
import { join } from 'path';
import env from './config/env';
import { completionsRoute } from './routes/completions.route';
import { moderateRoute } from './routes/moderate.route';
import { logsRoute } from './routes/logs.route';
import { adminRoute } from './routes/admin.route';
import { healthRoute } from './routes/health.route';
import { analyzeRoute } from './routes/analyze.route';
import { batchRoute } from './routes/batch.route';
import { proxyRoute } from './routes/proxy.route';
import { authRoute } from './routes/auth.route';
import { userRoute } from './routes/user.route';
import { getDatabase, initializePostgresTables } from './database/connection';
import { ApiKeyService } from './services/apiKeyService';
import { errorHandler } from './middleware/errorHandler';

async function initializeFreeTierCompanies(): Promise<void> {
  try {
    const apiKeyService = new ApiKeyService();

    // Check if free tier company already exists
    const existingCompanies = await apiKeyService.listCompanies();
    const freeTierCompany = existingCompanies.find(c => c.name === 'Free Tier Testing' && c.tier === 'free');

    if (!freeTierCompany) {
      // Create free tier company
      const company = await apiKeyService.createCompany('Free Tier Testing', undefined, 'free');

      // Create a free API key
      const { key } = await apiKeyService.createApiKey(company.id, 'Default Free Key');

      console.log('\n=== FREE TIER API KEY FOR TESTING ===');
      console.log(`Company: ${company.name} (${company.id})`);
      console.log(`API Key: ${key}`);
      console.log('Rate Limit: 100 requests/minute');
      console.log('Usage: Tracked for billing');
      console.log('=====================================\n');
    } else {
      // Check if company has an API key
      const apiKeys = await apiKeyService.listApiKeys(freeTierCompany.id);
      if (apiKeys.length === 0) {
        const { key } = await apiKeyService.createApiKey(freeTierCompany.id, 'Default Free Key');
        console.log('\n=== FREE TIER API KEY FOR TESTING ===');
        console.log(`Company: ${freeTierCompany.name} (${freeTierCompany.id})`);
        console.log(`API Key: ${key}`);
        console.log('Rate Limit: 100 requests/minute');
        console.log('=====================================\n');
      }
    }
  } catch (error: any) {
    console.warn(`Failed to initialize free tier companies: ${error.message}`);
  }
}

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === 'development'
          ? {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
          : undefined,
    },
  });

  // Security middleware
  await app.register(helmet, {
    contentSecurityPolicy: false, // API doesn't serve HTML
  });

  await app.register(cors, {
    origin: env.NODE_ENV === 'production'
      ? process.env.ALLOWED_ORIGINS?.split(',') || false
      : true, // Allow all in dev, restrict in prod
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.register(rateLimit, {
    max: parseInt(env.RATE_LIMIT_MAX, 10),
    timeWindow: parseInt(env.RATE_LIMIT_TIME_WINDOW, 10),
  });

  // Serve test page
  app.get('/test.html', async (_request, reply) => {
    try {
      const testPage = readFileSync(join(__dirname, '../public/test.html'), 'utf-8');
      reply.type('text/html').send(testPage);
    } catch (error) {
      reply.status(404).send('Test page not found');
    }
  });

  // Initialize database
  try {
    const db = getDatabase();

    // Test connection first
    try {
      await db.query('SELECT NOW()');
      app.log.info('Database connection successful');
    } catch (connError: any) {
      app.log.error(`Database connection failed: ${connError.message}`);
      app.log.error('Please check your DATABASE_URL environment variable');
      throw connError;
    }

    await initializePostgresTables(db);
    app.log.info('Database tables initialized successfully');

    // Verify tables were created
    const tablesResult = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
    `);
    app.log.info(`Database contains ${tablesResult.rows.length} tables`);

    // Initialize free tier companies for testing
    await initializeFreeTierCompanies();
  } catch (error: any) {
    app.log.error(`Database initialization failed: ${error.message}`);
    app.log.error('The API will continue, but database features will not work.');
    app.log.error('Run "npm run db:init" to initialize the database manually.');

    // In production, you might want to exit here
    if (env.NODE_ENV === 'production' && env.REQUIRE_AUTH === 'true') {
      app.log.error('Database is required in production mode. Exiting...');
      process.exit(1);
    }
  }

  // Register routes
  await app.register(completionsRoute);
  await app.register(moderateRoute);
  await app.register(logsRoute);
  await app.register(adminRoute);
  await app.register(healthRoute);
  await app.register(analyzeRoute);
  await app.register(batchRoute);
  await app.register(proxyRoute);
  await app.register(authRoute);
  await app.register(userRoute);

  // Error handler
  app.setErrorHandler(errorHandler);

  // 404 handler
  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({
      error: {
        type: 'not_found',
        message: 'Route not found',
      },
    });
  });

  return app;
}

