import { R2D2Redactor } from '../../src/redaction/r2d2Redactor';

// Mock database before importing
jest.mock('../../src/database/connection', () => {
  const mockDb = {
    prepare: (_sql: string) => ({
      run: () => ({ changes: 1, lastInsertRowid: 1 }),
      get: () => null,
      all: () => [],
    }),
    exec: () => {},
    query: async () => ({ rows: [], rowCount: 0 }),
    close: () => {},
  };
  return {
    getDatabase: () => mockDb,
    closeDatabase: () => {},
  };
});

describe('R2D2Redactor', () => {
  let redactor: R2D2Redactor;

  beforeEach(() => {
    redactor = new R2D2Redactor();
  });

  test('should redact email addresses', async () => {
    const text = 'Contact john.doe@example.com for details';
    const result = await redactor.redact(text);

    expect(result.sanitizedText).not.toContain('john.doe@example.com');
    // Token format is EMAIL_ADDRESS_001 or similar
    expect(result.sanitizedText).toMatch(/EMAIL_ADDRESS_\d{3}|EMAIL_\d{3}|\[EMAIL\]/);
    expect(result.tokens.length).toBeGreaterThan(0);
  });

  test('should redact multiple PII types', async () => {
    const text = 'John Doe, SSN 123-45-6789, email john@example.com, phone 555-123-4567';
    const result = await redactor.redact(text);

    expect(result.sanitizedText).not.toContain('123-45-6789');
    expect(result.sanitizedText).not.toContain('john@example.com');
    expect(result.sanitizedText).not.toContain('555-123-4567');
    expect(result.tokens.length).toBeGreaterThan(0);
  });

  test('should handle messages array', async () => {
    const messages = [
      { role: 'user', content: 'My email is test@example.com' },
      { role: 'assistant', content: 'I understand.' },
    ];

    const result = await redactor.redactMessages(messages);

    expect(result.sanitizedMessages[0].content).not.toContain('test@example.com');
    expect(result.allTokens.length).toBeGreaterThan(0);
  });

  test('should preserve text structure', async () => {
    const text = 'Hello, my name is John and my email is john@example.com.';
    const result = await redactor.redact(text);

    // Should maintain sentence structure
    expect(result.sanitizedText.split(' ').length).toBeGreaterThan(5);
    expect(result.sanitizedText).toContain('Hello');
  });
});

