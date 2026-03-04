#!/usr/bin/env node
/**
 * Middleware-Only Performance Test
 * Tests only the middleware pipeline (auth, policy, redaction) without external API calls
 */

const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'sk_346a21ecfba06e80af2ca8494bb74b62681fd80d840ebae7a9c0021e9b8d80e0';
const ITERATIONS = parseInt(process.env.ITERATIONS || '100');
const CONCURRENT = parseInt(process.env.CONCURRENT || '10');

// Test request that will be blocked by policy (no external API call)
// This tests only middleware: auth -> rate limit -> policy -> redaction
const testRequest = {
  model: 'gpt-3.5-turbo',
  messages: [
    {
      role: 'user',
      content: 'This is a test message with email test@example.com and phone 555-1234'
    }
  ]
};

async function makeRequest(client, requestData) {
  const startTime = process.hrtime.bigint();
  try {
    const response = await client.post('/v1/analyze', {
      text: requestData.messages[0].content,
      scanOptions: {
        pii: true,
        secrets: true,
        promptInjection: true,
        redact: true
      }
    });
    const endTime = process.hrtime.bigint();
    const latency = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    return { success: true, latency, status: response.status };
  } catch (error) {
    const endTime = process.hrtime.bigint();
    const latency = Number(endTime - startTime) / 1000000;
    // Even errors are useful - they show middleware processing time
    return {
      success: error.response?.status < 500,
      latency,
      status: error.response?.status || 0,
      error: error.message
    };
  }
}

async function runTest() {
  console.log('🚀 Middleware-Only Performance Test\n');
  console.log('This test measures ONLY middleware latency (no external API calls)\n');
  console.log(`API URL: ${API_URL}`);
  console.log(`Iterations: ${ITERATIONS}`);
  console.log(`Concurrent: ${CONCURRENT}\n`);

  const client = axios.create({
    baseURL: API_URL,
    timeout: 10000, // 10 second timeout (should be much faster)
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  // Warmup requests
  console.log('🔥 Warming up (10 requests)...');
  for (let i = 0; i < 10; i++) {
    await makeRequest(client, testRequest);
  }
  console.log('✅ Warmup complete\n');

  // Main test
  console.log(`📊 Running ${ITERATIONS} requests (${CONCURRENT} concurrent)...\n`);
  const results = [];
  const startTime = process.hrtime.bigint();

  // Create batches
  const batches = [];
  for (let i = 0; i < ITERATIONS; i += CONCURRENT) {
    const batch = [];
    for (let j = 0; j < CONCURRENT && (i + j) < ITERATIONS; j++) {
      batch.push(makeRequest(client, testRequest));
    }
    batches.push(Promise.all(batch));
  }

  // Execute batches
  for (const batch of batches) {
    const batchResults = await batch;
    results.push(...batchResults);
  }

  const totalTime = Number(process.hrtime.bigint() - startTime) / 1000000;

  // Calculate statistics
  const latencies = results.map(r => r.latency).filter(l => l > 0 && l < 10000); // Filter outliers
  const successful = results.filter(r => r.success).length;
  const failed = results.length - successful;

  if (latencies.length === 0) {
    console.log('❌ No valid latency measurements');
    return;
  }

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p95 = latencies[Math.floor(latencies.length * 0.95)];
  const p99 = latencies[Math.floor(latencies.length * 0.99)];
  const min = latencies[0];
  const max = latencies[latencies.length - 1];
  const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const throughput = (successful / totalTime) * 1000; // requests per second

  // Print results
  console.log('📈 Middleware Performance Results:\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Total Requests:     ${results.length}`);
  console.log(`Successful:         ${successful} (${((successful/results.length)*100).toFixed(1)}%)`);
  console.log(`Failed:             ${failed}`);
  console.log(`Total Time:         ${totalTime.toFixed(2)}ms`);
  console.log(`Throughput:         ${throughput.toFixed(2)} req/s`);
  console.log('');
  console.log('Middleware Latency (ms):');
  console.log(`  Min:              ${min.toFixed(2)}`);
  console.log(`  Max:              ${max.toFixed(2)}`);
  console.log(`  Average:          ${avg.toFixed(2)}`);
  console.log(`  P50 (Median):     ${p50.toFixed(2)}`);
  console.log(`  P95:              ${p95.toFixed(2)}`);
  console.log(`  P99:              ${p99.toFixed(2)}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Performance targets
  console.log('🎯 Performance Targets:');
  console.log(`  P95 < 50ms:       ${p95 < 50 ? '✅ PASS' : '❌ FAIL'} (${p95.toFixed(2)}ms)`);
  console.log(`  P99 < 100ms:      ${p99 < 100 ? '✅ PASS' : '❌ FAIL'} (${p99.toFixed(2)}ms)`);
  console.log(`  Avg < 50ms:       ${avg < 50 ? '✅ PASS' : '❌ FAIL'} (${avg.toFixed(2)}ms)`);
  console.log('');

  // Breakdown
  if (failed > 0) {
    const statusCounts = {};
    results.forEach(r => {
      const status = r.status || 'error';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    console.log('Status Breakdown:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });
  }

  return {
    total: results.length,
    successful,
    failed,
    totalTime,
    throughput,
    latencies: { min, max, avg, p50, p95, p99 }
  };
}

// Run test
runTest()
  .then(() => {
    console.log('\n✅ Test complete!');
    console.log('\n📝 Note: This measures middleware-only latency.');
    console.log('   End-to-end requests (with OpenAI) will be 2-5 seconds longer.');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  });




