import { ScanResult, Violation } from '../types';

export abstract class BaseScanner {
  abstract scan(text: string): Promise<ScanResult>;

  protected createViolation(
    type: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    message: string,
    position?: number,
    pattern?: string
  ): Violation {
    return {
      type,
      severity,
      message,
      position,
      pattern,
    };
  }

  protected createSafeResult(): ScanResult {
    return {
      isSafe: true,
      violations: [],
      riskScore: 0,
    };
  }

  protected createUnsafeResult(violations: Violation[]): ScanResult {
    const riskScore = violations.reduce((score, v) => {
      const severityScores = { low: 1, medium: 2, high: 4, critical: 8 };
      return score + severityScores[v.severity];
    }, 0);

    return {
      isSafe: false,
      violations,
      riskScore,
    };
  }
}

