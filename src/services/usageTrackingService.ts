import { randomBytes } from 'crypto';
import { getDatabase } from '../database/connection';
import { Pool } from 'pg';
import { UsageRecord } from '../types';

interface UsageRow {
  id: string;
  company_id: string;
  request_id: string;
  endpoint: string;
  tokens_used: number;
  model: string;
  cost_usd: number;
  timestamp: Date;
  violations: number;
}

// Token pricing (per 1M tokens) - adjust based on your pricing
const PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4': { input: 30, output: 60 },
  'gpt-4-turbo': { input: 10, output: 30 },
  'gpt-3.5-turbo': { input: 0.5, output: 1.5 },
  'claude-3-opus': { input: 15, output: 75 },
  'claude-3-sonnet': { input: 3, output: 15 },
  'claude-3-haiku': { input: 0.25, output: 1.25 },
  'default': { input: 1, output: 3 },
};

export class UsageTrackingService {
  private db: Pool;

  constructor() {
    this.db = getDatabase();
  }

  async trackUsage(
    companyId: string,
    requestId: string,
    endpoint: string,
    tokensUsed: number,
    model: string
  ): Promise<UsageRecord> {
    const id = randomBytes(16).toString('hex');
    const costUsd = this.calculateCost(tokensUsed, model);
    const timestamp = Date.now();

    await this.db.query(
      `INSERT INTO usage_tracking (id, company_id, request_id, endpoint, tokens_used, cost_usd, timestamp, model)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, companyId, requestId, endpoint, tokensUsed, costUsd, timestamp, model]
    );
    const result = await this.db.query('SELECT * FROM usage_tracking WHERE id = $1', [id]);
    return this.mapRowToUsageRecord(result.rows[0]);
  }

  async getUsage(
    companyId: string,
    startTime?: number,
    endTime?: number
  ): Promise<{ totalTokens: number; totalCost: number; requestCount: number }> {
    let query = 'SELECT SUM(tokens_used) as total_tokens, SUM(cost_usd) as total_cost, COUNT(*) as request_count FROM usage_tracking WHERE company_id = $1';
    const params: any[] = [companyId];

    if (startTime) {
      query += ' AND timestamp >= $2';
      params.push(startTime);
      if (endTime) {
        query += ' AND timestamp <= $3';
        params.push(endTime);
      }
    } else if (endTime) {
      query += ' AND timestamp <= $2';
      params.push(endTime);
    }

    const result = await this.db.query(query, params);
    const row = result.rows[0];
    return {
      totalTokens: parseInt(row.total_tokens || '0', 10),
      totalCost: parseFloat(row.total_cost || '0'),
      requestCount: parseInt(row.request_count || '0', 10),
    };
  }

  async getUsageByTimeRange(
    companyId: string,
    days: number = 30
  ): Promise<UsageRecord[]> {
    const startTime = Date.now() - (days * 24 * 60 * 60 * 1000);

    const result = await this.db.query(
      'SELECT * FROM usage_tracking WHERE company_id = $1 AND timestamp >= $2 ORDER BY timestamp DESC',
      [companyId, startTime]
    );
    return result.rows.map(this.mapRowToUsageRecord);
  }

  private calculateCost(tokens: number, model: string): number {
    const pricing = PRICING[model] || PRICING['default'];
    // Convert to cost per token (pricing is per 1M tokens)
    const inputCost = (tokens * pricing.input) / 1_000_000;
    const outputCost = (tokens * pricing.output) / 1_000_000;
    // Assume 50/50 split for simplicity, or you can track input/output separately
    return (inputCost + outputCost) / 2;
  }

  private mapRowToUsageRecord(row: UsageRow): UsageRecord {
    return {
      id: row.id,
      companyId: row.company_id,
      requestId: row.request_id,
      endpoint: row.endpoint,
      tokensUsed: row.tokens_used || 0,
      model: row.model,
      costUsd: Number(row.cost_usd),
      timestamp: row.timestamp.getTime(),
      violations: row.violations,
    };
  }
}
