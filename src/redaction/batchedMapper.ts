// Batched token mapper - reduces database round-trips

import { R2D2Mapper } from './r2d2Mapper';
import { randomBytes } from 'crypto';

interface PendingWrite {
  original: string;
  token: string;
  type: string;
  expiresIn?: number;
}

export class BatchedR2D2Mapper extends R2D2Mapper {
  private pendingWrites: PendingWrite[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private readonly BATCH_SIZE = 10;
  private readonly FLUSH_INTERVAL = 1000; // 1 second

  constructor() {
    super();
    // Auto-flush every second
    this.flushTimer = setInterval(() => this.flushBatch(), this.FLUSH_INTERVAL);
  }

  async storeMapping(
    original: string,
    token: string,
    type: string,
    expiresIn?: number
  ): Promise<void> {
    // Add to batch, don't await
    this.pendingWrites.push({ original, token, type, expiresIn });

    // Flush if batch is full
    if (this.pendingWrites.length >= this.BATCH_SIZE) {
      await this.flushBatch();
    }
  }

  private async flushBatch(): Promise<void> {
    if (this.pendingWrites.length === 0) {
      return;
    }

    const batch = this.pendingWrites.splice(0, this.BATCH_SIZE);
    const now = Date.now();

    try {
      // Build batch insert query
      const params: any[] = [];
      const values: string[] = [];
      
      batch.forEach((w, i) => {
        const id = randomBytes(16).toString('hex');
        const createdAt = now;
        const expiresAt = w.expiresIn ? createdAt + w.expiresIn : null;
        const base = i * 6;
        values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6})`);
        params.push(id, w.token, w.original, w.type, createdAt, expiresAt);
      });

      const query = `
        INSERT INTO redaction_tokens (id, token, original, type, created_at, expires_at)
        VALUES ${values.join(', ')}
        ON CONFLICT (token) DO UPDATE SET
          original = EXCLUDED.original,
          type = EXCLUDED.type,
          created_at = EXCLUDED.created_at,
          expires_at = EXCLUDED.expires_at
      `;

      // Access parent's protected db property
      await this.db.query(query, params);
    } catch (error) {
      console.error('Failed to batch insert tokens:', error);
      // Fallback to individual inserts
      for (const w of batch) {
        try {
          await super.storeMapping(w.original, w.token, w.type, w.expiresIn);
        } catch (err) {
          console.error('Failed to insert token:', err);
        }
      }
    }
  }

  destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    // Flush remaining on destroy
    this.flushBatch().catch(console.error);
  }
}

