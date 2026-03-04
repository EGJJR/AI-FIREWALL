#!/usr/bin/env tsx
/**
 * Database Initialization Script
 * 
 * This script initializes all required tables in the PostgreSQL database.
 * Run this script to set up your database schema:
 * 
 *   npm run db:init
 *   or
 *   npx tsx scripts/init-database.ts
 */

import { getDatabase, initializePostgresTables, closeDatabase } from '../src/database/connection';
import env from '../src/config/env';

async function main() {
  console.log('🔧 Initializing database...\n');
  console.log(`📊 Database URL: ${env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`); // Hide password
  console.log(`🌍 Environment: ${env.NODE_ENV}\n`);

  try {
    const db = getDatabase();
    
    // Test connection first
    console.log('🔌 Testing database connection...');
    await db.query('SELECT NOW()');
    console.log('✅ Database connection successful\n');

    // Initialize tables
    console.log('📋 Creating tables and indexes...');
    await initializePostgresTables(db);
    console.log('✅ All tables and indexes created successfully\n');

    // Verify tables exist
    console.log('🔍 Verifying tables...');
    const result = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);
    
    const tables = result.rows.map(row => row.table_name);
    console.log(`✅ Found ${tables.length} tables:`);
    tables.forEach(table => console.log(`   - ${table}`));
    
    // Check expected tables
    const expectedTables = [
      'redaction_tokens',
      'companies',
      'users',
      'api_keys',
      'usage_tracking',
      'audit_logs'
    ];
    
    const missingTables = expectedTables.filter(table => !tables.includes(table));
    
    if (missingTables.length > 0) {
      console.warn(`\n⚠️  Warning: Missing expected tables: ${missingTables.join(', ')}`);
    } else {
      console.log('\n✅ All expected tables are present');
    }

    // Check indexes
    console.log('\n🔍 Verifying indexes...');
    const indexResult = await db.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public'
      ORDER BY indexname;
    `);
    
    const indexes = indexResult.rows.map(row => row.indexname);
    console.log(`✅ Found ${indexes.length} indexes`);
    
    console.log('\n🎉 Database initialization complete!');
    
  } catch (error: any) {
    console.error('\n❌ Database initialization failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Tip: Check that your database server is running and DATABASE_URL is correct');
    } else if (error.code === '28P01') {
      console.error('\n💡 Tip: Check your database credentials in DATABASE_URL');
    } else if (error.message.includes('does not exist')) {
      console.error('\n💡 Tip: The database specified in DATABASE_URL does not exist. Create it first.');
    }
    
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

main();

