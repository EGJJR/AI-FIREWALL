// Mock database for tests when SQLite is not available
import { Pool } from 'pg';

let mockDb: any = null;

export function createMockDatabase(): any {
  if (mockDb) {
    return mockDb;
  }

  // Create a simple in-memory mock
  const data: Record<string, any[]> = {
    redaction_tokens: [],
    audit_logs: [],
  };

  mockDb = {
    prepare: (sql: string) => {
      return {
        run: (...args: any[]) => {
          // Simple mock - just return success
          return { changes: 1, lastInsertRowid: 1 };
        },
        get: (...args: any[]) => {
          // Return null for get operations
          return null;
        },
        all: (...args: any[]) => {
          // Return empty array for all operations
          return [];
        },
      };
    },
    exec: (sql: string) => {
      // Mock exec - do nothing
      return;
    },
    query: async (sql: string, params?: any[]) => {
      // Mock query for PostgreSQL
      return { rows: [], rowCount: 0 };
    },
    close: () => {
      // Mock close
    },
  };

  return mockDb;
}

// Mock the database module
jest.mock('../../src/database/connection', () => {
  const originalModule = jest.requireActual('../../src/database/connection');
  return {
    ...originalModule,
    getDatabase: () => {
      // Try to use PostgreSQL if available, otherwise use mock
      if (process.env.DATABASE_TYPE === 'postgres' && process.env.DATABASE_URL) {
        try {
          return new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 5,
          });
        } catch (e) {
          return createMockDatabase();
        }
      }
      return createMockDatabase();
    },
  };
});

