export interface ScanResult {
  isSafe: boolean;
  violations: Violation[];
  riskScore: number;
  sanitizedText?: string;
}

export interface Violation {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  position?: number;
  pattern?: string;
}

export interface RedactionToken {
  original: string;
  token: string;
  type: string;
  position: number;
}

export interface RedactionMap {
  [token: string]: {
    original: string;
    type: string;
    timestamp: number;
  };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  provider?: 'openai' | 'anthropic' | 'local';
  stream?: boolean;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: ChatMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface AuditLog {
  id: string;
  timestamp: number;
  userId?: string;
  companyId?: string;
  requestId: string;
  endpoint: string;
  sanitizedInput: string;
  sanitizedOutput?: string;
  violations: Violation[];
  provider: string;
  model: string;
  tokensUsed?: number;
  responseTime: number;
  sourceIp?: string;
}

export interface PolicyConfig {
  inputPolicies: {
    maxLength: number;
    blockedPatterns: string[];
    allowedProviders: string[];
    requireRedaction: boolean;
    scanForSecrets: boolean;
    scanForPII: boolean;
    scanForToxicity: boolean;
    scanForPromptInjection: boolean;
    enableLLMRedaction?: boolean; // Optional: enable LLM on already-redacted text (default: false)
  };
  outputPolicies: {
    maxLength: number;
    blockHallucinatedPII: boolean;
    validateJSON: boolean;
    enforceSchema: boolean;
    scanForSecrets: boolean;
    scanForToxicity: boolean;
  };
  redactionRules: {
    [key: string]: boolean;
  };
  logging: {
    logAllRequests: boolean;
    logViolations: boolean;
    logSanitizedInput: boolean;
    logSanitizedOutput: boolean;
    retentionDays: number;
  };
}

export interface ProviderConfig {
  enabled: boolean;
  baseUrl: string;
  defaultModel: string;
  timeout: number;
  maxRetries: number;
}

export interface Company {
  id: string;
  name: string;
  email?: string;
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
  rateLimitMax: number;
  rateLimitWindow: number;
  tier: 'free' | 'paid';
}

export interface ApiKey {
  id: string;
  companyId: string;
  keyHash: string;
  name?: string;
  createdAt: number;
  lastUsedAt?: number;
  expiresAt?: number;
  isActive: boolean;
}

export interface UsageRecord {
  id: string;
  companyId: string;
  requestId: string;
  endpoint: string;
  tokensUsed: number;
  model: string;
  costUsd: number;
  timestamp: number;
  violations: number;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  companyId: string;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
}
