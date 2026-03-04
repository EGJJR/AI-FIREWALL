import { PresidioScanner } from '../scanners/presidioScanner';
import { SecretsScanner } from '../scanners/secretsScanner';
import { BatchedR2D2Mapper } from './batchedMapper';
import { R2D2Mapper } from './r2d2Mapper';
import { RedactionToken } from '../types';
import { loadPolicyConfig } from '../config/policy';
import { findPatternMatches } from '../utils/redactionPatterns';
import { COMPILED_PATTERNS } from '../utils/patternCache';
import { SemanticDetector } from './semanticDetector';

export interface RedactionResult {
  sanitizedText: string;
  tokens: RedactionToken[];
  violations: Array<{ type: string; original: string; position: number }>;
}

export class R2D2Redactor {
  private presidioScanner: PresidioScanner;
  private secretsScanner: SecretsScanner;
  private mapper: R2D2Mapper;
  private policy: ReturnType<typeof loadPolicyConfig>;
  private semanticDetector: SemanticDetector;

  constructor() {
    this.presidioScanner = new PresidioScanner();
    this.secretsScanner = new SecretsScanner();
    this.mapper = new BatchedR2D2Mapper(); // Use batched mapper for performance
    this.policy = loadPolicyConfig();
    // LLM disabled by default for security - only use rule-based detection
    this.semanticDetector = new SemanticDetector({ enableLLM: false });
  }

  async redact(text: string): Promise<RedactionResult> {
    const tokens: RedactionToken[] = [];
    const violations: Array<{ type: string; original: string; position: number }> = [];
    let sanitizedText = text;

    // Reset token counter for new redaction session
    this.mapper.resetCounter();

    // PERFORMANCE OPTIMIZATION: Run all scans in parallel
    // Step 1-4: Parallel scanning (regex, Presidio, secrets, semantic)
    const scanPromises: Promise<any>[] = [];
    
    // Regex pattern matching (synchronous, but wrapped for consistency)
    let patternMatches: ReturnType<typeof findPatternMatches> = [];
    if (this.policy.inputPolicies.scanForPII) {
      patternMatches = findPatternMatches(text, COMPILED_PATTERNS);
    }
    
    // Presidio scan
    if (this.policy.inputPolicies.scanForPII) {
      scanPromises.push(this.presidioScanner.scan(text));
    } else {
      scanPromises.push(Promise.resolve({ isSafe: true, violations: [] }));
    }
    
    // Secrets scan
    if (this.policy.inputPolicies.scanForSecrets) {
      scanPromises.push(this.secretsScanner.scan(text));
    } else {
      scanPromises.push(Promise.resolve({ isSafe: true, violations: [] }));
    }
    
    // Semantic detection (rule-based only, no LLM)
    if (this.policy.inputPolicies.scanForPII) {
      scanPromises.push(this.semanticDetector.detect(text, { enableLLM: false }).catch(() => []));
    } else {
      scanPromises.push(Promise.resolve([]));
    }
    
    // Execute all scans in parallel
    const [piiResult, secretsResult, semanticDetections] = await Promise.all(scanPromises);
    
    // Collect violations from all scans
    // Pattern matches (already computed)
    for (const match of patternMatches) {
      violations.push({
        type: match.type,
        original: match.pattern,
        position: match.position,
      });
    }
    
    // Presidio violations
    if (!piiResult.isSafe) {
      for (const violation of piiResult.violations) {
        if (violation.position !== undefined && violation.pattern) {
          violations.push({
            type: violation.type,
            original: violation.pattern,
            position: violation.position,
          });
        }
      }
    }
    
    // Secrets violations
    if (!secretsResult.isSafe) {
      for (const violation of secretsResult.violations) {
        if (violation.position !== undefined && violation.pattern) {
          violations.push({
            type: violation.type,
            original: violation.pattern,
            position: violation.position,
          });
        }
      }
    }
    
    // Semantic violations
    for (const detection of semanticDetections) {
      violations.push({
        type: detection.type,
        original: detection.text,
        position: detection.position,
      });
    }

    // Step 5: REDACT FIRST - Apply all local detections before any LLM calls
    const entitiesToRedact = new Map<string, { original: string; position: number; type: string }>();

    for (const violation of violations) {
      const key = `${violation.position}_${violation.original}`;
      if (!entitiesToRedact.has(key)) {
        entitiesToRedact.set(key, {
          original: violation.original,
          position: violation.position,
          type: violation.type,
        });
      }
    }

    // Step 6: Generate tokens and replace in reverse order (to preserve positions)
    // PERFORMANCE: Build replacement array first, then single-pass replacement
    const sortedEntities = Array.from(entitiesToRedact.values()).sort((a, b) => b.position - a.position);
    const replacements: Array<{ start: number; end: number; replacement: string }> = [];

    for (const entity of sortedEntities) {
      const token = this.mapper.generateToken(entity.type);
      const tokenObj: RedactionToken = {
        original: entity.original,
        token,
        type: entity.type,
        position: entity.position,
      };
      tokens.push(tokenObj);

      // Store mapping in database (batched, non-blocking)
      this.mapper.storeMapping(entity.original, token, entity.type, 24 * 60 * 60 * 1000); // 24 hours - no await!

      // Build replacement array
      replacements.push({
        start: entity.position,
        end: entity.position + entity.original.length,
        replacement: token,
      });
    }

    // Single-pass replacement (more efficient than multiple substring calls)
    for (let i = replacements.length - 1; i >= 0; i--) {
      const r = replacements[i];
      sanitizedText = sanitizedText.slice(0, r.start) + r.replacement + sanitizedText.slice(r.end);
    }

    // Step 7: OPTIONAL LLM semantic detection on ALREADY REDACTED text
    // Only if explicitly enabled in policy and text is not too long
    // This is safe because sensitive data is already redacted
    const enableLLMRedaction = (this.policy.inputPolicies as any).enableLLMRedaction ?? false;
    if (enableLLMRedaction && sanitizedText.length < 10000) {
      try {
        // Use Promise.race with timeout to prevent hanging
        const detectionPromise = this.semanticDetector.detect(sanitizedText, { enableLLM: true });
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Semantic detection timeout')), 8000);
        });

        const semanticDetections = await Promise.race([detectionPromise, timeoutPromise]);
        
        // Apply additional redactions from LLM (on already-redacted text)
        const additionalEntities: Array<{ original: string; position: number; type: string }> = [];
        for (const detection of semanticDetections) {
          // Only add if not already redacted (check if position contains a token)
          const textAtPosition = sanitizedText.substring(
            detection.position,
            detection.position + Math.min(detection.text.length, 50)
          );
          // Check if this position already has a token (contains underscore and numbers)
          if (!textAtPosition.match(/[A-Z_]+_\d+/)) {
            additionalEntities.push({
              original: detection.text,
              position: detection.position,
              type: detection.type,
            });
          }
        }

        // Apply additional redactions
        const sortedAdditional = additionalEntities.sort((a, b) => b.position - a.position);
        for (const entity of sortedAdditional) {
          const token = this.mapper.generateToken(entity.type);
          const tokenObj: RedactionToken = {
            original: entity.original,
            token,
            type: entity.type,
            position: entity.position,
          };
          tokens.push(tokenObj);
          await this.mapper.storeMapping(entity.original, token, entity.type, 24 * 60 * 60 * 1000);
          sanitizedText =
            sanitizedText.substring(0, entity.position) +
            token +
            sanitizedText.substring(entity.position + entity.original.length);
        }
      } catch (error: any) {
        // Silently continue - already redacted text is safe
        if (error.message !== 'Semantic detection timeout') {
          console.warn('LLM semantic detection failed (text already redacted):', error.message);
        }
      }
    }

    return {
      sanitizedText,
      tokens,
      violations,
    };
  }

  async redactMessages(messages: Array<{ role: string; content: string }>): Promise<{
    sanitizedMessages: Array<{ role: string; content: string }>;
    allTokens: RedactionToken[];
    allViolations: Array<{ type: string; original: string; position: number }>;
  }> {
    const allTokens: RedactionToken[] = [];
    const allViolations: Array<{ type: string; original: string; position: number }> = [];
    const sanitizedMessages: Array<{ role: string; content: string }> = [];

    for (const message of messages) {
      const result = await this.redact(message.content);
      allTokens.push(...result.tokens);
      allViolations.push(...result.violations);
      sanitizedMessages.push({
        role: message.role,
        content: result.sanitizedText,
      });
    }

    return {
      sanitizedMessages,
      allTokens,
      allViolations,
    };
  }
}

