// Test data utilities - mock data for testing only
import type { Request, Violation, Policy, RoutingRule, ApiKey, Insight, Log } from '../../types';

// Generate test requests
export const createTestRequest = (overrides?: Partial<Request>): Request => ({
  id: `req_${Math.random().toString(36).substring(2, 15)}`,
  timestamp: Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000,
  endpoint: '/v1/chat/completions',
  model: 'gpt-4',
  tokens: 100,
  redactions: 0,
  violations: [],
  status: 'allowed',
  sourceIp: '127.0.0.1',
  cost: 0.001,
  ...overrides,
});

// Generate test violations
export const createTestViolation = (overrides?: Partial<Violation>): Violation => ({
  type: 'pii',
  severity: 'medium',
  detected: 'Detected PII in request',
  confidence: 85,
  ...overrides,
});

// Generate test policies
export const createTestPolicy = (overrides?: Partial<Policy>): Policy => ({
  id: `policy_${Math.random().toString(36).substring(2, 15)}`,
  name: 'Test Policy',
  type: 'pii',
  enabled: true,
  threshold: 0.8,
  action: 'sanitize',
  config: {},
  ...overrides,
});

// Generate test routing rules
export const createTestRoutingRule = (overrides?: Partial<RoutingRule>): RoutingRule => ({
  id: `rule_${Math.random().toString(36).substring(2, 15)}`,
  name: 'Test Rule',
  ruleType: 'model',
  condition: 'model == "gpt-4"',
  destinationModel: 'openai',
  policies: [],
  status: 'active',
  ...overrides,
});

// Generate test API keys
export const createTestApiKey = (overrides?: Partial<ApiKey>): ApiKey => ({
  id: `key_${Math.random().toString(36).substring(2, 15)}`,
  name: 'Test Key',
  key: 'sk_test_' + Math.random().toString(36).substring(2, 32),
  createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
  lastUsedAt: Date.now() - 1000 * 60 * 5,
  isActive: true,
  usageCount: 100,
  requestsCount: 100,
  tokensUsed: 10000,
  ...overrides,
});

// Generate test insights
export const createTestInsight = (overrides?: Partial<Insight>): Insight => ({
  id: `insight_${Math.random().toString(36).substring(2, 15)}`,
  type: 'anomaly',
  title: 'Test Insight',
  description: 'This is a test insight',
  confidence: 85,
  severity: 'medium',
  timestamp: Date.now() - 1000 * 60 * 15,
  actionable: true,
  ...overrides,
});

// Generate test logs
export const createTestLog = (overrides?: Partial<Log>): Log => ({
  id: `log_${Math.random().toString(36).substring(2, 15)}`,
  timestamp: Date.now() - Math.random() * 24 * 60 * 60 * 1000,
  level: 'info',
  category: 'system',
  message: 'Test log message',
  metadata: {},
  ...overrides,
});

// Helper to create arrays of test data
export const createTestRequests = (count: number): Request[] => {
  return Array.from({ length: count }, () => createTestRequest());
};

export const createTestPolicies = (count: number): Policy[] => {
  return Array.from({ length: count }, () => createTestPolicy());
};

export const createTestLogs = (count: number): Log[] => {
  return Array.from({ length: count }, () => createTestLog());
};




