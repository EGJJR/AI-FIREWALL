// Main sanitize function - hybrid redaction engine
// Combines: Regex patterns + NER (Presidio) + LLM semantic detection

import { PresidioScanner } from '../scanners/presidioScanner';
import { SecretsScanner } from '../scanners/secretsScanner';
import { findPatternMatches, ALL_PATTERNS } from './redactionPatterns';
import { getRedactionTag } from './entityMapping';
import { SemanticDetector } from '../redaction/semanticDetector';

export interface RedactionMatch {
  type: string;
  original: string;
  position: number;
  redactionTag: string;
  source: 'regex' | 'ner' | 'semantic' | 'secrets';
}

export interface SanitizeOptions {
  enableLLM?: boolean;
  enableNER?: boolean;
  enableRegex?: boolean;
  enableSecrets?: boolean;
  llmProvider?: 'openai' | 'anthropic';
  llmModel?: string;
}

/**
 * Main sanitize function - comprehensive redaction
 */
export async function sanitize(text: string, options: SanitizeOptions = {}): Promise<string> {
  const opts = {
    enableLLM: options.enableLLM ?? true,
    enableNER: options.enableNER ?? true,
    enableRegex: options.enableRegex ?? true,
    enableSecrets: options.enableSecrets ?? true,
    ...options,
  };

  const allMatches: RedactionMatch[] = [];

  // Step 1: Regex pattern matching
  if (opts.enableRegex) {
    const patternMatches = findPatternMatches(text, ALL_PATTERNS);
    for (const match of patternMatches) {
      allMatches.push({
        type: match.type,
        original: match.pattern,
        position: match.position,
        redactionTag: match.redactionTag,
        source: 'regex',
      });
    }
  }

  // Step 2: NER (Presidio) detection
  if (opts.enableNER) {
    try {
      const presidioScanner = new PresidioScanner();
      const nerResult = await presidioScanner.scan(text);
      
      if (!nerResult.isSafe) {
        for (const violation of nerResult.violations) {
          if (violation.position !== undefined && violation.pattern) {
            allMatches.push({
              type: violation.type,
              original: violation.pattern,
              position: violation.position,
              redactionTag: getRedactionTag(violation.type),
              source: 'ner',
            });
          }
        }
      }
    } catch (error) {
      console.warn('NER detection failed:', error);
    }
  }

  // Step 3: Secrets detection
  if (opts.enableSecrets) {
    try {
      const secretsScanner = new SecretsScanner();
      const secretsResult = await secretsScanner.scan(text);
      
      if (!secretsResult.isSafe) {
        for (const violation of secretsResult.violations) {
          if (violation.position !== undefined && violation.pattern) {
            allMatches.push({
              type: violation.type,
              original: violation.pattern,
              position: violation.position,
              redactionTag: '[REDACTED_SECRET]',
              source: 'secrets',
            });
          }
        }
      }
    } catch (error) {
      console.warn('Secrets detection failed:', error);
    }
  }

  // Step 4: LLM semantic detection
  if (opts.enableLLM) {
    try {
      const semanticDetector = new SemanticDetector({
        enableLLM: opts.enableLLM,
        llmProvider: opts.llmProvider,
        llmModel: opts.llmModel,
      });
      
      const semanticDetections = await semanticDetector.detect(text, {
        enableLLM: opts.enableLLM,
        llmProvider: opts.llmProvider,
        llmModel: opts.llmModel,
      });

      for (const detection of semanticDetections) {
        allMatches.push({
          type: detection.type,
          original: detection.text,
          position: detection.position,
          redactionTag: detection.redactionTag,
          source: 'semantic',
        });
      }
    } catch (error) {
      console.warn('Semantic detection failed:', error);
    }
  }

  // Step 5: Merge and deduplicate matches
  const mergedMatches = mergeMatches(allMatches);

  // Step 6: Apply redactions in reverse order (to preserve positions)
  let sanitized = text;
  const sortedMatches = mergedMatches.sort((a, b) => b.position - a.position);

  for (const match of sortedMatches) {
    // Find the actual occurrence in the text (handle overlapping matches)
    const beforeText = sanitized.substring(0, match.position);
    const afterText = sanitized.substring(match.position);
    
    // Check if the original text still exists at this position
    if (afterText.startsWith(match.original)) {
      sanitized = beforeText + match.redactionTag + afterText.substring(match.original.length);
    } else {
      // Try to find the pattern nearby (in case text shifted)
      const searchStart = Math.max(0, match.position - 50);
      const searchEnd = Math.min(sanitized.length, match.position + match.original.length + 50);
      const searchText = sanitized.substring(searchStart, searchEnd);
      const foundIndex = searchText.indexOf(match.original);
      
      if (foundIndex !== -1) {
        const actualPosition = searchStart + foundIndex;
        sanitized =
          sanitized.substring(0, actualPosition) +
          match.redactionTag +
          sanitized.substring(actualPosition + match.original.length);
      }
    }
  }

  return sanitized;
}

/**
 * Merge overlapping matches, preferring higher confidence/specificity
 */
function mergeMatches(matches: RedactionMatch[]): RedactionMatch[] {
  const merged: RedactionMatch[] = [];
  const seen = new Map<string, RedactionMatch>();

  // Priority: semantic > ner > regex > secrets
  const priority: Record<string, number> = {
    semantic: 4,
    ner: 3,
    regex: 2,
    secrets: 1,
  };

  for (const match of matches) {
    const key = `${match.position}_${match.original.substring(0, 20)}`;
    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, match);
      merged.push(match);
    } else {
      // Keep the higher priority match
      if (priority[match.source] > priority[existing.source]) {
        const index = merged.indexOf(existing);
        if (index !== -1) {
          merged[index] = match;
          seen.set(key, match);
        }
      }
    }
  }

  return merged;
}

/**
 * Check if text contains any sensitive information (quick check)
 */
export async function containsSensitiveInfo(text: string): Promise<boolean> {
  const quickMatches = findPatternMatches(text, ALL_PATTERNS);
  return quickMatches.length > 0;
}

