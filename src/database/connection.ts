import { Pool } from 'pg';
import env from '../config/env';

let db: Pool | null = null;

export function getDatabase(): Pool {
  if (db) {
    return db;
  }

  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is required. Please set DATABASE_URL in your .env file for PostgreSQL connection.'
    );
  }

  // Optimized for Neon PostgreSQL (serverless) and other PostgreSQL providers
  const isNeon = env.DATABASE_URL.includes('neon.tech');
  db = new Pool({
    connectionString: env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000, // Increased for serverless (Neon may need more time)
    // Neon requires SSL connections
    ssl: isNeon ? { rejectUnauthorized: false } : undefined,
  });

  return db;
}

export async function initializePostgresTables(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS redaction_tokens (
      id TEXT PRIMARY KEY,
      token TEXT UNIQUE NOT NULL,
      original TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      expires_at BIGINT
    )
  `);

  // Companies table (must be created first for foreign key references)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL,
      is_active BOOLEAN DEFAULT true,
      rate_limit_max INTEGER DEFAULT 100,
      rate_limit_window INTEGER DEFAULT 60000,
      tier TEXT DEFAULT 'free'
    )
  `);

  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      company_id TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL,
      last_login_at BIGINT,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    )
  `);

  // API keys table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      name TEXT,
      created_at BIGINT NOT NULL,
      last_used_at BIGINT,
      expires_at BIGINT,
      is_active BOOLEAN DEFAULT true,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    )
  `);

  // Usage tracking table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usage_tracking (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      request_id TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      tokens_used INTEGER DEFAULT 0,
      cost_usd REAL DEFAULT 0,
      timestamp BIGINT NOT NULL,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    )
  `);

  // Audit logs table (with company_id)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp BIGINT NOT NULL,
      user_id TEXT,
      company_id TEXT,
      request_id TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      sanitized_input TEXT NOT NULL,
      sanitized_output TEXT,
      violations TEXT,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      tokens_used INTEGER,
      response_time INTEGER NOT NULL,
      source_ip TEXT
    )
  `);

  // Add source_ip column if it doesn't exist (for existing databases)
  await pool.query(`
    DO $$ 
    BEGIN 
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'audit_logs' AND column_name = 'source_ip'
      ) THEN
        ALTER TABLE audit_logs ADD COLUMN source_ip TEXT;
      END IF;
    END $$;
  `);

  // Create indexes
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON audit_logs(company_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_request_id ON audit_logs(request_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_source_ip ON audit_logs(source_ip);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_redaction_tokens_token ON redaction_tokens(token);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_companies_active ON companies(is_active);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_api_keys_company ON api_keys(company_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_usage_company ON usage_tracking(company_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_usage_timestamp ON usage_tracking(timestamp);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_users_company ON users(company_id);
  `);
}

export function closeDatabase(): void {
  if (db) {
    db.end();
    db = null;
  }
}
