#!/usr/bin/env tsx
/**
 * Database Verification Script
 * 
 * This script verifies the database connection and shows the current state
 * of tables and data.
 * 
 * Run: npm run db:verify
 */

import { getDatabase, closeDatabase } from '../src/database/connection';
import env from '../src/config/env';

async function main() {
  console.log('🔍 Verifying database setup...\n');
  console.log(`📊 Database URL: ${env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`);
  console.log(`🌍 Environment: ${env.NODE_ENV}\n`);

  try {
    const db = getDatabase();
    
    // Test connection
    console.log('🔌 Testing connection...');
    const connectionTest = await db.query('SELECT NOW() as current_time, version() as pg_version');
    console.log(`✅ Connected to PostgreSQL`);
    console.log(`   Server time: ${connectionTest.rows[0].current_time}`);
    console.log(`   Version: ${connectionTest.rows[0].pg_version.split(',')[0]}\n`);

    // List all tables
    console.log('📋 Checking tables...');
    const tablesResult = await db.query(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns 
         WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);
    
    const tables = tablesResult.rows;
    
    if (tables.length === 0) {
      console.log('⚠️  No tables found in the database!');
      console.log('💡 Run: npm run db:init to initialize the database schema\n');
      process.exit(1);
    }
    
    console.log(`✅ Found ${tables.length} tables:\n`);
    
    const expectedTables = [
      'redaction_tokens',
      'companies',
      'users',
      'api_keys',
      'usage_tracking',
      'audit_logs'
    ];
    
    for (const table of tables) {
      const isExpected = expectedTables.includes(table.table_name);
      const marker = isExpected ? '✅' : '⚠️ ';
      console.log(`${marker} ${table.table_name} (${table.column_count} columns)`);
      
      // Count rows
      try {
        const countResult = await db.query(`SELECT COUNT(*) as count FROM ${table.table_name}`);
        const count = parseInt(countResult.rows[0].count);
        if (count > 0) {
          console.log(`   └─ ${count} rows`);
        }
      } catch (err) {
        // Ignore errors for counting
      }
    }
    
    // Check for missing expected tables
    const foundTableNames = tables.map(t => t.table_name);
    const missingTables = expectedTables.filter(t => !foundTableNames.includes(t));
    
    if (missingTables.length > 0) {
      console.log(`\n⚠️  Missing expected tables: ${missingTables.join(', ')}`);
      console.log('💡 Run: npm run db:init to create missing tables\n');
    } else {
      console.log('\n✅ All expected tables are present');
    }
    
    // Check indexes
    console.log('\n🔍 Checking indexes...');
    const indexesResult = await db.query(`
      SELECT 
        indexname,
        tablename
      FROM pg_indexes 
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname;
    `);
    
    console.log(`✅ Found ${indexesResult.rows.length} indexes`);
    if (indexesResult.rows.length > 0) {
      const indexesByTable: Record<string, string[]> = {};
      indexesResult.rows.forEach(row => {
        if (!indexesByTable[row.tablename]) {
          indexesByTable[row.tablename] = [];
        }
        indexesByTable[row.tablename].push(row.indexname);
      });
      
      for (const [table, indexes] of Object.entries(indexesByTable)) {
        console.log(`   ${table}: ${indexes.length} indexes`);
      }
    }
    
    // Sample data counts
    console.log('\n📊 Data Summary:');
    try {
      const companiesCount = await db.query('SELECT COUNT(*) as count FROM companies');
      const usersCount = await db.query('SELECT COUNT(*) as count FROM users');
      const apiKeysCount = await db.query('SELECT COUNT(*) as count FROM api_keys');
      const auditLogsCount = await db.query('SELECT COUNT(*) as count FROM audit_logs');
      const usageCount = await db.query('SELECT COUNT(*) as count FROM usage_tracking');
      
      console.log(`   Companies: ${companiesCount.rows[0].count}`);
      console.log(`   Users: ${usersCount.rows[0].count}`);
      console.log(`   API Keys: ${apiKeysCount.rows[0].count}`);
      console.log(`   Audit Logs: ${auditLogsCount.rows[0].count}`);
      console.log(`   Usage Records: ${usageCount.rows[0].count}`);
    } catch (err: any) {
      console.log(`   ⚠️  Could not retrieve data counts: ${err.message}`);
    }
    
    console.log('\n✅ Database verification complete!\n');
    
  } catch (error: any) {
    console.error('\n❌ Database verification failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Tip: Check that your database server is running');
    } else if (error.code === '28P01') {
      console.error('\n💡 Tip: Check your database credentials');
    } else if (error.message.includes('does not exist')) {
      console.error('\n💡 Tip: The database does not exist. Create it first.');
    }
    
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

main();

