import { randomBytes } from 'crypto';
import { RedactionMap } from '../types';
import { getDatabase } from '../database/connection';
import { Pool } from 'pg';

export class R2D2Mapper {
  private tokenCounter: Map<string, number> = new Map();
  protected db: Pool; // Changed to protected for subclass access

  constructor() {
    this.db = getDatabase();
  }

  generateToken(type: string): string {
    const count = (this.tokenCounter.get(type) || 0) + 1;
    this.tokenCounter.set(type, count);
    const paddedCount = count.toString().padStart(3, '0');
    return `${type.toUpperCase()}_${paddedCount}`;
  }

  async storeMapping(original: string, token: string, type: string, expiresIn?: number): Promise<void> {
    const id = randomBytes(16).toString('hex');
    const createdAt = Date.now();
    const expiresAt = expiresIn ? createdAt + expiresIn : null;

    await this.db.query(
      `INSERT INTO redaction_tokens (id, token, original, type, created_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (token) DO UPDATE SET original = $3, type = $4, created_at = $5, expires_at = $6`,
      [id, token, original, type, createdAt, expiresAt]
    );
  }

  async getMapping(token: string): Promise<{ original: string; type: string } | null> {
    const result = await this.db.query(
      'SELECT original, type FROM redaction_tokens WHERE token = $1 AND (expires_at IS NULL OR expires_at > $2)',
      [token, Date.now()]
    );
    if (result.rows.length === 0) {
      return null;
    }
    return {
      original: result.rows[0].original,
      type: result.rows[0].type,
    };
  }

  async getAllMappings(tokens: string[]): Promise<RedactionMap> {
    const map: RedactionMap = {};

    const placeholders = tokens.map((_, i) => `$${i + 1}`).join(',');
    const result = await this.db.query(
      `SELECT token, original, type, created_at FROM redaction_tokens 
       WHERE token IN (${placeholders}) AND (expires_at IS NULL OR expires_at > $${tokens.length + 1})`,
      [...tokens, Date.now()]
    );
    for (const row of result.rows) {
      map[row.token] = {
        original: row.original,
        type: row.type,
        timestamp: row.created_at,
      };
    }

    return map;
  }

  async cleanupExpiredTokens(): Promise<void> {
    const now = Date.now();
    await this.db.query('DELETE FROM redaction_tokens WHERE expires_at IS NOT NULL AND expires_at < $1', [now]);
  }

  resetCounter(): void {
    this.tokenCounter.clear();
  }
}
