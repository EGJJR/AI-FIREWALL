import { BaseScanner } from './baseScanner';
import { ScanResult } from '../types';

export class SecretsScanner extends BaseScanner {
  // Pre-compile patterns at class level for performance
  private static readonly COMPILED_PATTERNS: Array<{ name: string; regex: RegExp; severity: 'low' | 'medium' | 'high' | 'critical' }> = [
    {
      name: 'AWS_ACCESS_KEY',
      regex: /AKIA[0-9A-Z]{16}/i,
      severity: 'critical',
    },
    {
      name: 'AWS_SECRET_KEY',
      regex: /aws_secret_access_key\s*=\s*['"]?[A-Za-z0-9/+=]{40}['"]?/i,
      severity: 'critical',
    },
    {
      name: 'GITHUB_TOKEN',
      regex: /ghp_[A-Za-z0-9]{36}/i,
      severity: 'critical',
    },
    {
      name: 'GENERIC_API_KEY',
      regex: /(api[_-]?key|apikey)\s*[:=]\s*['"]?[A-Za-z0-9\-_]{20,}['"]?/i,
      severity: 'high',
    },
    {
      name: 'JWT_TOKEN',
      regex: /eyJ[A-Za-z0-9\-_]+\.eyJ[A-Za-z0-9\-_]+\.?[A-Za-z0-9\-_]*/,
      severity: 'high',
    },
    {
      name: 'PRIVATE_KEY',
      regex: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/i,
      severity: 'critical',
    },
    {
      name: 'DATABASE_URL',
      regex: /(postgresql?|mysql|mongodb):\/\/[^\s'"]+/i,
      severity: 'high',
    },
    {
      name: 'PASSWORD',
      regex: /(password|pwd|passwd)\s*[:=]\s*['"]?[^\s'"]{8,}['"]?/i,
      severity: 'high',
    },
  ];
  
  private get patterns() {
    return SecretsScanner.COMPILED_PATTERNS;
  }

  async scan(text: string): Promise<ScanResult> {
    const violations: Array<{
      type: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      message: string;
      position?: number;
      pattern?: string;
    }> = [];

    // Use pre-compiled patterns (no recompilation)
    for (const pattern of this.patterns) {
      // Ensure regex has global flag for matchAll
      let regex = pattern.regex;
      if (!regex.flags.includes('g')) {
        regex = new RegExp(regex.source, regex.flags + 'g');
      }
      const matches = Array.from(text.matchAll(regex));
      for (const match of matches) {
        if (match.index !== undefined) {
          violations.push(
            this.createViolation(
              pattern.name,
              pattern.severity,
              `Potential ${pattern.name} detected`,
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

