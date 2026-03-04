#!/usr/bin/env node
/**
 * Test Redis Rate Limiting
 * Tests distributed rate limiting with Redis
 */

const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'sk_346a21ecfba06e80af2ca8494bb74b62681fd80d840ebae7a9c0021e9b8d80e0';

async function testRateLimit() {
  console.log('🧪 Testing Rate Limiting\n');
  console.log(`API URL: ${API_URL}\n`);

  const client = axios.create({
    baseURL: API_URL,
    timeout: 10000,
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  // Test 1: Check server status
  console.log('📊 Test 1: Checking Server Status...');
  try {
    const health = await client.get('/health').catch(() => null);
    if (health) {
      console.log('✅ Server is running');
      console.log('Health status:', health.data.status);
    } else {
      console.log('⚠️  Health endpoint returned error (server may still be running)');
    }
    console.log('');
  } catch (error) {
    console.log('⚠️  Health check:', error.message);
    console.log('(Continuing with rate limit test...)\n');
  }

  // Test 2: Make requests to test rate limiting
  console.log('📊 Test 2: Testing Rate Limiting (15 requests)...\n');
  
  const results = [];
  const requests = [];
  
  for (let i = 1; i <= 15; i++) {
    requests.push(
      client.post('/v1/analyze', {
        text: `Test request ${i}`,
        scanOptions: {
          pii: true,
          secrets: false,
          promptInjection: false,
          redact: false
        }
      })
        .then(response => ({
          request: i,
          status: response.status,
          rateLimited: false
        }))
        .catch(error => ({
          request: i,
          status: error.response?.status || 0,
          rateLimited: error.response?.status === 429,
          message: error.response?.data?.error?.message || error.message
        }))
    );
  }

  const responses = await Promise.all(requests);
  
  let successCount = 0;
  let rateLimitedCount = 0;
  let errorCount = 0;

  responses.forEach(result => {
    if (result.rateLimited) {
      rateLimitedCount++;
      console.log(`Request ${result.request}: ⚠️  Rate Limited (429)`);
    } else if (result.status === 200) {
      successCount++;
      console.log(`Request ${result.request}: ✅ Success (200)`);
    } else {
      errorCount++;
      console.log(`Request ${result.request}: ❌ Error (${result.status})`);
    }
  });

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Results:');
  console.log(`  Successful: ${successCount}`);
  console.log(`  Rate Limited: ${rateLimitedCount}`);
  console.log(`  Errors: ${errorCount}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 3: Check if Redis is being used
  console.log('📊 Test 3: Checking Redis Connection...\n');
  
  try {
    const { getRedisClient, isRedisAvailable } = require('./dist/utils/redis.js');
    const client = getRedisClient();
    const available = isRedisAvailable();
    
    if (client && available) {
      console.log('✅ Redis: Connected and available');
      console.log('✅ Distributed rate limiting: ENABLED');
      
      // Test Redis connection
      try {
        await client.ping();
        console.log('✅ Redis ping: SUCCESS');
      } catch (err) {
        console.log('⚠️  Redis ping: FAILED (but client exists)');
      }
    } else if (process.env.REDIS_URL) {
      console.log('⚠️  Redis: Configured but not connected');
      console.log('ℹ️  Using in-memory fallback');
    } else {
      console.log('ℹ️  Redis: Not configured');
      console.log('ℹ️  Using in-memory rate limiting (single instance only)');
    }
  } catch (error) {
    console.log('⚠️  Could not check Redis status:', error.message);
  }

  console.log('\n✅ Test complete!');
}

testRateLimit()
  .catch(error => {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  });

