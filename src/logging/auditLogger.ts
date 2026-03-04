import { randomBytes } from 'crypto';
import { AuditLog } from '../types';
import { getDatabase } from '../database/connection';
import { Pool } from 'pg';
import { loadPolicyConfig } from '../config/policy';

export class AuditLogger {
  private db: Pool;
  private policy: ReturnType<typeof loadPolicyConfig>;

  constructor() {
    this.db = getDatabase();
    this.policy = loadPolicyConfig();
  }

  async log(auditLog: Omit<AuditLog, 'id'>): Promise<string> {
    const id = randomBytes(16).toString('hex');
    const fullLog: AuditLog = {
      ...auditLog,
      id,
    };

    if (!this.policy.logging.logAllRequests && auditLog.violations.length === 0) {
      return id; // Skip logging if policy doesn't require it
    }

    const violationsJson = JSON.stringify(auditLog.violations);

    await this.db.query(
      `INSERT INTO audit_logs (
        id, timestamp, user_id, company_id, request_id, endpoint, sanitized_input, 
        sanitized_output, violations, provider, model, tokens_used, response_time, source_ip
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        id,
        fullLog.timestamp,
        fullLog.userId || null,
        fullLog.companyId || null,
        fullLog.requestId,
        fullLog.endpoint,
        this.policy.logging.logSanitizedInput ? fullLog.sanitizedInput : '[REDACTED]',
        this.policy.logging.logSanitizedOutput ? fullLog.sanitizedOutput || null : null,
        violationsJson,
        fullLog.provider,
        fullLog.model,
        fullLog.tokensUsed || null,
        fullLog.responseTime,
        fullLog.sourceIp || null,
      ]
    );

    return id;
  }

  async getLogs(
    limit: number = 100,
    offset: number = 0,
    userId?: string,
    companyId?: string,
    startTime?: number,
    endTime?: number
  ): Promise<AuditLog[]> {
    let query = 'SELECT * FROM audit_logs WHERE 1=1';
    const params: any[] = [];
    let paramCount = 0;

    if (userId) {
      paramCount++;
      query += ` AND user_id = $${paramCount}`;
      params.push(userId);
    }

    if (companyId) {
      paramCount++;
      query += ` AND company_id = $${paramCount}`;
      params.push(companyId);
    }

    if (startTime) {
      paramCount++;
      query += ` AND timestamp >= $${paramCount}`;
      params.push(startTime);
    }

    if (endTime) {
      paramCount++;
      query += ` AND timestamp <= $${paramCount}`;
      params.push(endTime);
    }

    query += ' ORDER BY timestamp DESC';
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);

    const result = await this.db.query(query, params);
    return result.rows.map(this.mapRowToAuditLog);
  }

  async getLogById(id: string): Promise<AuditLog | null> {
    const result = await this.db.query('SELECT * FROM audit_logs WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return null;
    }
    return this.mapRowToAuditLog(result.rows[0]);
  }

  async cleanupOldLogs(): Promise<void> {
    const retentionDays = this.policy.logging.retentionDays || 90;
    const cutoffTime = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

    await this.db.query('DELETE FROM audit_logs WHERE timestamp < $1', [cutoffTime]);
  }

  private mapRowToAuditLog(row: any): AuditLog {
    return {
      id: row.id,
      timestamp: row.timestamp,
      userId: row.user_id,
      companyId: row.company_id,
      requestId: row.request_id,
      endpoint: row.endpoint,
      sanitizedInput: row.sanitized_input,
      sanitizedOutput: row.sanitized_output,
      violations: JSON.parse(row.violations || '[]'),
      provider: row.provider,
      model: row.model,
      tokensUsed: row.tokens_used,
      responseTime: row.response_time,
      sourceIp: row.source_ip,
    };
  }
}
