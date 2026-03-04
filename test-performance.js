#!/usr/bin/env node
/**
 * Performance Test Script
 * Measures latency improvements from optimizations
 */

const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'sk_346a21ecfba06e80af2ca8494bb74b62681fd80d840ebae7a9c0021e9b8d80e0';
const ITERATIONS = parseInt(process.env.ITERATIONS || '50');
const CONCURRENT = parseInt(process.env.CONCURRENT || '5');

// Sample request payload
const sampleRequest = {
  model: 'gpt-3.5-turbo',
  messages: [
    {
      role: 'user',
      content: 'Hello, my name is John Doe and my email is john.doe@example.com. My phone number is (555) 123-4567. Can you help me?'
    }
  ],
  temperature: 0.7,
  max_tokens: 100
};

// Test data with PII (to trigger redaction)
const testRequests = [
  {
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'user',
        content: 'My email is john.doe@example.com and my phone is 555-123-4567'
      }
    ]
  },
  {
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'user',
        content: 'Contact me at jane.smith@company.com or call 1-800-555-0199'
      }
    ]
  },
  {
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'user',
        content: 'Send invoice to billing@example.org, phone: (212) 555-1234'
      }
    ]
  }
];

async function makeRequest(client, requestData) {
  const startTime = Date.now();
  try {
    const response = await client.post('/v1/chat/completions', requestData);
    const latency = Date.now() - startTime;
    return { success: true, latency, status: response.status };
  } catch (error) {
    const latency = Date.now() - startTime;
    return {
      success: false,
      latency,
      status: error.response?.status || 0,
      error: error.message
    };
  }
}

async function runTest() {
  console.log('🚀 Performance Test Starting...\n');
  console.log(`API URL: ${API_URL}`);
  console.log(`Iterations: ${ITERATIONS}`);
  console.log(`Concurrent: ${CONCURRENT}\n`);

  const client = axios.create({
    baseURL: API_URL,
    timeout: 60000,
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  // Warmup requests
  console.log('🔥 Warming up (5 requests)...');
  for (let i = 0; i < 5; i++) {
    await makeRequest(client, sampleRequest);
  }
  console.log('✅ Warmup complete\n');

  // Main test
  console.log(`📊 Running ${ITERATIONS} requests (${CONCURRENT} concurrent)...\n`);
  const results = [];
  const startTime = Date.now();

  // Create batches
  const batches = [];
  for (let i = 0; i < ITERATIONS; i += CONCURRENT) {
    const batch = [];
    for (let j = 0; j < CONCURRENT && (i + j) < ITERATIONS; j++) {
      const requestData = testRequests[(i + j) % testRequests.length];
      batch.push(makeRequest(client, requestData));
    }
    batches.push(Promise.all(batch));
  }

  // Execute batches
  for (const batch of batches) {
    const batchResults = await batch;
    results.push(...batchResults);
  }

  const totalTime = Date.now() - startTime;

  // Calculate statistics
  const latencies = results.map(r => r.latency).filter(l => l > 0);
  const successful = results.filter(r => r.success).length;
  const failed = results.length - successful;

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p95 = latencies[Math.floor(latencies.length * 0.95)];
  const p99 = latencies[Math.floor(latencies.length * 0.99)];
  const min = latencies[0];
  const max = latencies[latencies.length - 1];
  const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const throughput = (successful / totalTime) * 1000; // requests per second

  // Print results
  console.log('📈 Performance Results:\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Total Requests:     ${results.length}`);
  console.log(`Successful:         ${successful} (${((successful/results.length)*100).toFixed(1)}%)`);
  console.log(`Failed:             ${failed}`);
  console.log(`Total Time:         ${totalTime}ms`);
  console.log(`Throughput:         ${throughput.toFixed(2)} req/s`);
  console.log('');
  console.log('Latency Statistics:');
  console.log(`  Min:              ${min}ms`);
  console.log(`  Max:              ${max}ms`);
  console.log(`  Average:          ${avg.toFixed(2)}ms`);
  console.log(`  P50 (Median):     ${p50}ms`);
  console.log(`  P95:              ${p95}ms`);
  console.log(`  P99:              ${p99}ms`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Performance targets
  console.log('🎯 Performance Targets:');
  console.log(`  P95 < 50ms:       ${p95 < 50 ? '✅ PASS' : '❌ FAIL'} (${p95}ms)`);
  console.log(`  P99 < 100ms:      ${p99 < 100 ? '✅ PASS' : '❌ FAIL'} (${p99}ms)`);
  console.log(`  Avg < 50ms:       ${avg < 50 ? '✅ PASS' : '❌ FAIL'} (${avg.toFixed(2)}ms)`);
  console.log('');

  // Breakdown by status
  const statusCounts = {};
  results.forEach(r => {
    const status = r.status || 'error';
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  });
  
  if (Object.keys(statusCounts).length > 1 || failed > 0) {
    console.log('Status Breakdown:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });
    console.log('');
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
    console.log('✅ Test complete!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  });




