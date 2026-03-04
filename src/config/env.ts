import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  
  // Database (PostgreSQL required)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required for PostgreSQL connection'),
  
  // LLM Providers
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  
  // Services
  PRESIDIO_SERVICE_URL: z.string().default('http://localhost:5000'),
  LLM_GUARD_SERVICE_URL: z.string().default('http://localhost:5001'),
  
  // Security
  ENCRYPTION_KEY: z.string().min(32).default('change-this-32-character-key-now!'),
  JWT_SECRET: z.string().default('change-this-jwt-secret'),
  
  // Rate Limiting
  RATE_LIMIT_MAX: z.string().default('100'),
  RATE_LIMIT_TIME_WINDOW: z.string().default('60000'),
  
  // Redis (optional - for distributed rate limiting)
  REDIS_URL: z.string().optional(),
  
  // Authentication
  REQUIRE_AUTH: z.string().default('true'),
  
  // Policy
  POLICY_FILE_PATH: z.string().default('./config/policies.json'),
});

export type Env = z.infer<typeof envSchema>;

let env: Env;

try {
  env = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('Environment validation error:', error.errors);
    process.exit(1);
  }
  throw error;
}

export default env;

