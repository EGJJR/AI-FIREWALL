import axios, { AxiosInstance } from 'axios';
import { BaseScanner } from './baseScanner';
import { ScanResult, Violation } from '../types';
import env from '../config/env';
import { loadPolicyConfig } from '../config/policy';
import { createPooledClient } from '../utils/httpClientPool';

export interface PresidioEntity {
  entity_type: string;
  start: number;
  end: number;
  score: number;
}

export class PresidioScanner extends BaseScanner {
  private serviceUrl: string;
  private policy: ReturnType<typeof loadPolicyConfig>;
  private client?: AxiosInstance;

  constructor() {
    super();
    this.serviceUrl = env.PRESIDIO_SERVICE_URL;
    this.policy = loadPolicyConfig();
    
    // Use pooled client for connection reuse
    if (this.serviceUrl && this.serviceUrl !== 'http://localhost:5000') {
      this.client = createPooledClient(this.serviceUrl, 5000);
    }
  }

  async scan(text: string): Promise<ScanResult> {
    // If Presidio service is not available, fall back to regex-based detection
    if (!this.serviceUrl || this.serviceUrl === 'http://localhost:5000') {
      return this.fallbackScan(text);
    }

    try {
      // Use pooled client if available, otherwise create new request
      const httpClient = this.client || axios;
      const response = await httpClient.post(
        `${this.serviceUrl}/analyze`,
        {
          text,
          language: 'en',
          entities: this.getEnabledEntities(),
        },
        {
          timeout: 5000,
        }
      );

      const entities: PresidioEntity[] = response.data || [];
      if (entities.length === 0) {
        return this.createSafeResult();
      }

      const violations: Violation[] = entities.map((entity) =>
        this.createViolation(
          entity.entity_type,
          entity.score > 0.8 ? 'high' : 'medium',
          `PII detected: ${entity.entity_type}`,
          entity.start,
          text.substring(entity.start, entity.end)
        )
      );

      return this.createUnsafeResult(violations);
    } catch (error) {
      console.warn('Presidio service unavailable, using fallback scanner:', error);
      return this.fallbackScan(text);
    }
  }

  async anonymize(text: string, entities?: PresidioEntity[]): Promise<string> {
    if (!entities) {
      const scanResult = await this.scan(text);
      if (scanResult.isSafe) {
        return text;
      }
      // Extract entities from violations
      entities = scanResult.violations
        .filter((v) => v.position !== undefined)
        .map((v) => ({
          entity_type: v.type,
          start: v.position || 0,
          end: (v.position || 0) + (v.pattern?.length || 0),
          score: v.severity === 'high' ? 0.9 : 0.7,
        }));
    }

    if (entities.length === 0) {
      return text;
    }

    // If Presidio service is available, use it for anonymization
    if (this.serviceUrl && this.serviceUrl !== 'http://localhost:5000') {
      try {
        const httpClient = this.client || axios;
        const response = await httpClient.post(
          `${this.serviceUrl}/anonymize`,
          {
            text,
            entities,
            anonymizers: this.getAnonymizers(),
          },
          {
            timeout: 5000,
          }
        );
        return response.data.text || text;
      } catch (error) {
        console.warn('Presidio anonymization unavailable, using fallback:', error);
      }
    }

    // Fallback: simple replacement
    let anonymized = text;
    for (const entity of entities.sort((a, b) => b.start - a.start)) {
      const replacement = this.getReplacementForEntity(entity.entity_type);
      anonymized =
        anonymized.substring(0, entity.start) +
        replacement +
        anonymized.substring(entity.end);
    }

    return anonymized;
  }

  private getEnabledEntities(): string[] {
    const rules = this.policy.redactionRules;
    const entities: string[] = [];

    if (rules.redactEmail) entities.push('EMAIL_ADDRESS');
    if (rules.redactPhone) entities.push('PHONE_NUMBER');
    if (rules.redactSSN) entities.push('US_SSN');
    if (rules.redactCreditCard) entities.push('CREDIT_CARD');
    if (rules.redactIPAddress) entities.push('IP_ADDRESS');
    if (rules.redactNames) {
      entities.push('PERSON', 'FIRST_NAME', 'LAST_NAME');
    }
    if (rules.redactAddresses) entities.push('LOCATION', 'ADDRESS');
    if (rules.redactPHI) {
      entities.push('MEDICAL_RECORD_NUMBER', 'DATE_TIME');
    }

    return entities;
  }

  private getAnonymizers(): Record<string, any> {
    return {
      DEFAULT: { type: 'replace', new_value: '[REDACTED]' },
      EMAIL_ADDRESS: { type: 'replace', new_value: '[EMAIL]' },
      PHONE_NUMBER: { type: 'replace', new_value: '[PHONE]' },
      US_SSN: { type: 'replace', new_value: '[SSN]' },
      CREDIT_CARD: { type: 'replace', new_value: '[CARD]' },
      IP_ADDRESS: { type: 'replace', new_value: '[IP]' },
      PERSON: { type: 'replace', new_value: '[PERSON]' },
    };
  }

  private getReplacementForEntity(entityType: string): string {
    const replacements: Record<string, string> = {
      EMAIL_ADDRESS: '[EMAIL]',
      PHONE_NUMBER: '[PHONE]',
      US_SSN: '[SSN]',
      CREDIT_CARD: '[CARD]',
      IP_ADDRESS: '[IP]',
      PERSON: '[PERSON]',
      FIRST_NAME: '[PERSON]',
      LAST_NAME: '[PERSON]',
      LOCATION: '[LOCATION]',
      ADDRESS: '[ADDRESS]',
    };
    return replacements[entityType] || '[REDACTED]';
  }

  private fallbackScan(text: string): ScanResult {
    const violations: Violation[] = [];
    const rules = this.policy.redactionRules;

    // Email (use pre-compiled regex from cache)
    if (rules.redactEmail) {
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi;
      const matches = Array.from(text.matchAll(emailRegex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation('EMAIL_ADDRESS', 'high', 'Email address detected', match.index, match[0])
          );
        }
      }
    }

    // Phone
    if (rules.redactPhone) {
      const phoneRegex = /\b(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/gi;
      const matches = Array.from(text.matchAll(phoneRegex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation('PHONE_NUMBER', 'high', 'Phone number detected', match.index, match[0])
          );
        }
      }
    }

    // SSN
    if (rules.redactSSN) {
      const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/gi;
      const matches = Array.from(text.matchAll(ssnRegex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation('US_SSN', 'critical', 'SSN detected', match.index, match[0])
          );
        }
      }
    }

    // Credit Card
    if (rules.redactCreditCard) {
      const ccRegex = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/gi;
      const matches = Array.from(text.matchAll(ccRegex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation('CREDIT_CARD', 'critical', 'Credit card detected', match.index, match[0])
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

