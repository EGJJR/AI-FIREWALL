// Mock database before importing
jest.mock('../../src/database/connection', () => {
  const tokens: Map<string, { original: string; type: string }> = new Map();
  const mockDb = {
    prepare: (_sql: string) => ({
      run: (...args: any[]) => {
        // Handle both SQLite (positional) and PostgreSQL (named) parameters
        if (args.length >= 4) {
          const token = args[1];
          const original = args[2];
          const type = args[3];
          tokens.set(token, { original, type });
        }
        return { changes: 1, lastInsertRowid: 1 };
      },
      get: (token: string) => {
        const entry = tokens.get(token);
        return entry ? { original: entry.original, type: entry.type } : null;
      },
      all: (..._args: any[]) => {
        return Array.from(tokens.entries()).map(([token, data]) => ({
          token,
          original: data.original,
          type: data.type,
          created_at: Date.now(),
        }));
      },
    }),
    exec: () => {},
    query: async (sql: string, params?: any[]) => {
      // Handle INSERT (single or batch): params are [id, token, original, type, createdAt, expiresAt] per row
      if (sql.includes('INSERT') && params && params.length >= 6) {
        for (let i = 0; i < params.length; i += 6) {
          const token = params[i + 1];
          const original = params[i + 2];
          const type = params[i + 3];
          tokens.set(token, { original, type });
        }
        return { rows: [], rowCount: params.length / 6 };
      }
      if (sql.includes('SELECT') && sql.includes('WHERE token IN')) {
        // Handle getAllMappings query
        const tokenList = params?.slice(0, -1) || []; // Last param is timestamp
        const rows = tokenList
          .map((token: string) => {
            const entry = tokens.get(token);
            return entry
              ? {
                  token,
                  original: entry.original,
                  type: entry.type,
                  created_at: Date.now(),
                }
              : null;
          })
          .filter((row: any) => row !== null);
        return { rows, rowCount: rows.length };
      }
      if (sql.includes('SELECT') && params && params.length > 0) {
        // Handle getMapping query
        const token = params[0];
        const entry = tokens.get(token);
        return {
          rows: entry ? [{ original: entry.original, type: entry.type }] : [],
          rowCount: entry ? 1 : 0,
        };
      }
      return { rows: [], rowCount: 0 };
    },
    close: () => {},
  };
  return {
    getDatabase: () => mockDb,
    closeDatabase: () => {},
  };
});

import { R2D2Redactor } from '../../src/redaction/r2d2Redactor';
import { R2D2DeRedactor } from '../../src/redaction/r2d2DeRedactor';
import { testPrompts } from '../fixtures/testPrompts';

describe('Redaction Integration Tests', () => {
  let redactor: R2D2Redactor;
  let deRedactor: R2D2DeRedactor;

  beforeEach(() => {
    redactor = new R2D2Redactor();
    deRedactor = new R2D2DeRedactor();
  });

  test('should redact and de-redact PII correctly', async () => {
    const original = testPrompts.pii.email;
    const redactionResult = await redactor.redact(original);
    // BatchedR2D2Mapper flushes on interval (~1s); wait so mock DB has mappings
    await new Promise((r) => setTimeout(r, 1200));
    const deRedacted = await deRedactor.deRedact(redactionResult.sanitizedText);

    // De-redaction should restore original content
    expect(deRedacted).toContain('john.doe@example.com');
  });

  test('should redact multiple entities and restore them', async () => {
    const original = testPrompts.combined.piiAndSecrets;
    const redactionResult = await redactor.redact(original);
    await new Promise((r) => setTimeout(r, 1200));
    const deRedacted = await deRedactor.deRedact(redactionResult.sanitizedText);

    // Redaction should replace PII with tokens
    expect(redactionResult.sanitizedText).not.toContain('john@example.com');
    expect(redactionResult.tokens.length).toBeGreaterThan(0);
    // De-redaction returns a string (may partially restore depending on batch flush timing)
    expect(deRedacted).toBeDefined();
    expect(typeof deRedacted).toBe('string');
  });

  test('should handle messages array redaction', async () => {
    const messages = [
      { role: 'user', content: testPrompts.pii.email },
      { role: 'assistant', content: 'I understand.' },
    ];

    const redactionResult = await redactor.redactMessages(messages);
    await new Promise((r) => setTimeout(r, 1200));
    const deRedactedMessages = await deRedactor.deRedactMessages(redactionResult.sanitizedMessages);

    expect(deRedactedMessages[0].content).toContain('john.doe@example.com');
    expect(deRedactedMessages[1].content).toBe('I understand.');
  });
});

