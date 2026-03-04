import axios from 'axios';
import { BaseScanner } from './baseScanner';
import { ScanResult, Violation } from '../types';
import env from '../config/env';
import { loadPolicyConfig } from '../config/policy';

export class LLMGuardOutputScanner extends BaseScanner {
  private serviceUrl: string;
  private policy: ReturnType<typeof loadPolicyConfig>;

  constructor() {
    super();
    this.serviceUrl = env.LLM_GUARD_SERVICE_URL;
    this.policy = loadPolicyConfig();
  }

  async scan(text: string): Promise<ScanResult> {
    // If LLM-Guard service is not available, fall back to basic checks
    if (!this.serviceUrl || this.serviceUrl === 'http://localhost:5001') {
      return this.fallbackScan(text);
    }

    try {
      const response = await axios.post(
        `${this.serviceUrl}/scan/output`,
        {
          text,
          scanners: {
            Toxicity: this.policy.outputPolicies.scanForToxicity,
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

    // Check for potential hallucinated PII (if policy requires it)
    if (this.policy.outputPolicies.blockHallucinatedPII) {
      // Look for patterns that might indicate hallucinated PII
      const piiPatterns = [
        /\b\d{3}-\d{2}-\d{4}\b/g, // SSN-like
        /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit card-like
      ];

      for (const pattern of piiPatterns) {
        const matches = Array.from(text.matchAll(pattern));
        if (matches.length > 0) {
          violations.push(
            this.createViolation(
              'HALLUCINATED_PII',
              'high',
              'Potential hallucinated PII detected in output',
              matches[0].index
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

