// Async audit logger - non-blocking
// Uses queue for fire-and-forget logging

import { AuditLogger } from './auditLogger';
import { AuditLog } from '../types';

export class AsyncAuditLogger {
  private logger: AuditLogger;
  private queue: Array<Omit<AuditLog, 'id'>> = [];
  private processing = false;
  private readonly BATCH_SIZE = 10;
  private readonly FLUSH_INTERVAL = 5000; // 5 seconds

  constructor() {
    this.logger = new AuditLogger();
    
    // Start background processor
    setInterval(() => this.processQueue(), this.FLUSH_INTERVAL);
  }

  /**
   * Log asynchronously - non-blocking
   */
  log(auditLog: Omit<AuditLog, 'id'>): void {
    // Add to queue, don't await
    this.queue.push(auditLog);
    
    // Trigger immediate processing if queue is large
    if (this.queue.length >= this.BATCH_SIZE && !this.processing) {
      setImmediate(() => this.processQueue());
    }
  }

  /**
   * Process queue in background
   */
  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    try {
      // Process in batches
      const batch = this.queue.splice(0, this.BATCH_SIZE);
      
      // Log all in parallel (fire-and-forget)
      await Promise.allSettled(
        batch.map((log) => this.logger.log(log).catch((err) => {
          console.error('Failed to log audit entry:', err);
        }))
      );
    } catch (error) {
      console.error('Error processing audit queue:', error);
    } finally {
      this.processing = false;
    }
  }

  /**
   * Flush remaining logs (for graceful shutdown)
   */
  async flush(): Promise<void> {
    while (this.queue.length > 0) {
      await this.processQueue();
    }
  }
}




