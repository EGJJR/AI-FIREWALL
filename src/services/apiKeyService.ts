import { randomBytes } from 'crypto';
import bcrypt from 'bcrypt';
import { getDatabase } from '../database/connection';
import { Pool } from 'pg';
import { ApiKey, Company } from '../types';

export class ApiKeyService {
  private db: Pool;

  constructor() {
    this.db = getDatabase();
  }

  async createCompany(name: string, email?: string, tier: 'free' | 'paid' = 'free'): Promise<Company> {
    const id = randomBytes(16).toString('hex');
    const now = Date.now();

    await this.db.query(
      `INSERT INTO companies (id, name, email, created_at, updated_at, tier) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, name, email || null, now, now, tier]
    );
    const result = await this.db.query('SELECT * FROM companies WHERE id = $1', [id]);
    return this.mapRowToCompany(result.rows[0]);
  }

  async createApiKey(companyId: string, name?: string, expiresInDays?: number): Promise<{ key: string; apiKey: ApiKey }> {
    const id = randomBytes(16).toString('hex');
    const rawKey = `sk_${randomBytes(32).toString('hex')}`;
    const keyHash = await bcrypt.hash(rawKey, 10);
    const now = Date.now();
    const expiresAt = expiresInDays ? now + (expiresInDays * 24 * 60 * 60 * 1000) : null;

    await this.db.query(
      `INSERT INTO api_keys (id, company_id, key_hash, name, created_at, expires_at) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, companyId, keyHash, name || null, now, expiresAt]
    );
    const result = await this.db.query('SELECT * FROM api_keys WHERE id = $1', [id]);
    return { key: rawKey, apiKey: this.mapRowToApiKey(result.rows[0]) };
  }

  async validateApiKey(apiKey: string): Promise<{ company: Company; apiKey: ApiKey } | null> {
    if (!apiKey || !apiKey.startsWith('sk_')) {
      return null;
    }

    const result = await this.db.query(
      `SELECT ak.*, c.id as company_id, c.name, c.email, c.created_at as company_created_at, 
              c.updated_at, c.is_active as company_is_active, c.rate_limit_max, c.rate_limit_window, c.tier
       FROM api_keys ak
       JOIN companies c ON ak.company_id = c.id
       WHERE ak.is_active = true AND c.is_active = true`
    );
    const keys = result.rows;

    for (const row of keys) {
      const isValid = await bcrypt.compare(apiKey, row.key_hash);
      if (isValid) {
        // Check expiration
        if (row.expires_at && row.expires_at < Date.now()) {
          continue;
        }

        // Update last_used_at
        const now = Date.now();
        await this.db.query(
          'UPDATE api_keys SET last_used_at = $1 WHERE id = $2',
          [now, row.id]
        );

        return {
          company: this.mapRowToCompany(row),
          apiKey: this.mapRowToApiKey(row),
        };
      }
    }

    return null;
  }

  async getCompany(companyId: string): Promise<Company | null> {
    const result = await this.db.query('SELECT * FROM companies WHERE id = $1', [companyId]);
    if (result.rows.length === 0) return null;
    return this.mapRowToCompany(result.rows[0]);
  }

  async listCompanies(): Promise<Company[]> {
    const result = await this.db.query('SELECT * FROM companies ORDER BY created_at DESC');
    return result.rows.map(this.mapRowToCompany);
  }

  async listApiKeys(companyId?: string): Promise<ApiKey[]> {
    const query = companyId
      ? 'SELECT * FROM api_keys WHERE company_id = $1 ORDER BY created_at DESC'
      : 'SELECT * FROM api_keys ORDER BY created_at DESC';
    const result = companyId
      ? await this.db.query(query, [companyId])
      : await this.db.query(query);
    return result.rows.map(this.mapRowToApiKey);
  }

  async deactivateApiKey(keyId: string): Promise<void> {
    await this.db.query('UPDATE api_keys SET is_active = false WHERE id = $1', [keyId]);
  }

  async updateCompanyTier(companyId: string, tier: 'free' | 'paid'): Promise<Company> {
    const now = Date.now();
    await this.db.query(
      'UPDATE companies SET tier = $1, updated_at = $2 WHERE id = $3',
      [tier, now, companyId]
    );
    const result = await this.db.query('SELECT * FROM companies WHERE id = $1', [companyId]);
    if (result.rows.length === 0) {
      throw new Error('Company not found');
    }
    return this.mapRowToCompany(result.rows[0]);
  }

  private mapRowToCompany(row: any): Company {
    // When joining with api_keys, row.id is the API key ID, not company ID
    // Use company_id if available (from JOIN), otherwise use id (direct company query)
    const companyId = row.company_id || row.id;
    return {
      id: companyId,
      name: row.name,
      email: row.email,
      createdAt: row.created_at || row.company_created_at,
      updatedAt: row.updated_at,
      isActive: row.is_active !== false && (row.company_is_active !== false && row.company_is_active !== null),
      rateLimitMax: row.rate_limit_max || 100,
      rateLimitWindow: row.rate_limit_window || 60000,
      tier: (row.tier || 'free') as 'free' | 'paid',
    };
  }

  private mapRowToApiKey(row: any): ApiKey {
    return {
      id: row.id,
      companyId: row.company_id,
      keyHash: row.key_hash,
      name: row.name,
      createdAt: row.created_at || row.createdAt,
      lastUsedAt: row.last_used_at || row.lastUsedAt,
      expiresAt: row.expires_at || row.expiresAt,
      isActive: row.is_active !== false,
    };
  }
}
