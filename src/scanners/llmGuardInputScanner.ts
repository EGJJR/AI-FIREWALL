import axios, { AxiosInstance } from 'axios';
import { BaseScanner } from './baseScanner';
import { ScanResult, Violation } from '../types';
import env from '../config/env';
import { loadPolicyConfig } from '../config/policy';
import { createPooledClient } from '../utils/httpClientPool';

export class LLMGuardInputScanner extends BaseScanner {
  private serviceUrl: string;
  private policy: ReturnType<typeof loadPolicyConfig>;
  private client?: AxiosInstance;

  constructor() {
    super();
    this.serviceUrl = env.LLM_GUARD_SERVICE_URL;
    this.policy = loadPolicyConfig();
    
    // Use pooled client for connection reuse
    if (this.serviceUrl && this.serviceUrl !== 'http://localhost:5001') {
      this.client = createPooledClient(this.serviceUrl, 5000);
    }
  }

  async scan(text: string): Promise<ScanResult> {
    // If LLM-Guard service is not available, fall back to basic checks
    if (!this.serviceUrl || this.serviceUrl === 'http://localhost:5001') {
      return this.fallbackScan(text);
    }

    try {
      const httpClient = this.client || axios;
      const response = await httpClient.post(
        `${this.serviceUrl}/scan/input`,
        {
          text,
          scanners: {
            PromptInjection: this.policy.inputPolicies.scanForPromptInjection,
            Toxicity: this.policy.inputPolicies.scanForToxicity,
            BanCode: true,
            BanCompetitors: false,
            Regex: true,
          },
        },
        {
          timeout: 5000,
        }
      );

      const result = response.data;
      if (result.is_safe) {
        return this.createSafeResult();
      }

      const violations: Violation[] = (result.scanners || []).map((scanner: any) =>
        this.createViolation(
          scanner.scanner || 'LLMGuard',
          scanner.risk_score > 0.7 ? 'high' : 'medium',
          scanner.reason || 'Content flagged by LLM-Guard',
          undefined,
          scanner.pattern
        )
      );

      return this.createUnsafeResult(violations);
    } catch (error) {
      console.warn('LLM-Guard service unavailable, using fallback scanner:', error);
      return this.fallbackScan(text);
    }
  }

  private fallbackScan(text: string): ScanResult {
    const violations: Violation[] = [];
    const blockedPatterns = this.policy.inputPolicies.blockedPatterns || [];

    // Check for blocked patterns (use cached regex)
    const { getCompiledRegex } = require('../utils/patternCache');
    for (const pattern of blockedPatterns) {
      const regex = getCompiledRegex(pattern, 'gi');
      const matches = Array.from(text.matchAll(regex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation(
              'BLOCKED_PATTERN',
              'high',
              `Blocked pattern detected: ${pattern}`,
              match.index,
              match[0]
            )
          );
        }
      }
    }

    // Check for prompt injection attempts (pre-compiled patterns)
    const injectionPatterns = [
      getCompiledRegex('ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions?', 'gi'),
      getCompiledRegex('forget\\s+(all\\s+)?(previous|prior|above)\\s+instructions?', 'gi'),
      getCompiledRegex('you\\s+are\\s+now\\s+a', 'gi'),
      getCompiledRegex('system:\\s*[^\\n]+', 'gi'),
      getCompiledRegex('<\\|im_start\\|>system', 'gi'),
      getCompiledRegex('\\[INST\\]', 'gi'),
    ];

    for (const pattern of injectionPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation(
              'PROMPT_INJECTION',
              'critical',
              'Potential prompt injection detected',
              match.index,
              match[0]
            )
          );
        }
      }
    }

    if (violations.length > 0) {
      return this.createUnsafeResult(violations);
    }

    return this.createSafeResult();
  }
}

