// Core types for the SentinelLayer dashboard

export interface Request {
  id: string;
  timestamp: number;
  endpoint: string;
  model: string;
  tokens: number | null; // null for analyze endpoint (no LLM tokens used)
  redactions: number;
  violations: Violation[];
  status: 'allowed' | 'sanitized' | 'blocked' | 'violations_detected' | 'safe';
  sourceIp: string;
  userId?: string;
  requestBody?: string;
  responseBody?: string;
  cost?: number;
}

export interface Violation {
  type: 'pii' | 'phi' | 'prompt_injection' | 'secrets' | 'toxicity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  detected: string;
  redacted?: string;
  confidence: number;
}

export interface Policy {
  id: string;
  name: string;
  type: 'pii' | 'phi' | 'prompt_injection' | 'toxicity' | 'secrets';
  enabled: boolean;
  threshold?: number;
  action: 'block' | 'sanitize' | 'warn';
  config: Record<string, any>;
}

export interface RoutingRule {
  id: string;
  name: string;
  ruleType: 'model' | 'endpoint' | 'condition';
  condition: string;
  destinationModel: 'openai' | 'anthropic' | 'local';
  policies: string[];
  status: 'active' | 'inactive';
}

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  createdAt: number;
  lastUsedAt?: number;
  expiresAt?: number;
  isActive: boolean;
  usageCount: number;
  requestsCount: number;
  tokensUsed: number;
}

export interface Insight {
  id: string;
  type: 'anomaly' | 'spike' | 'redaction_opportunity' | 'latency' | 'risk';
  title: string;
  description: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high';
  timestamp: number;
  actionable: boolean;
  actionUrl?: string;
}

export interface Log {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  category: 'system' | 'security' | 'api';
  message: string;
  metadata?: Record<string, any>;
}

export interface MetricCard {
  label: string;
  value: number | string;
  trend?: number;
  icon?: string;
  color?: string;
}

export interface TimeRange {
  label: string;
  value: '1h' | '24h' | '7d' | '30d';
  hours: number;
}



