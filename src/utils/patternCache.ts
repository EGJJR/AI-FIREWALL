// Regex pattern cache for performance
// Pre-compiles all regex patterns at module load time

import { ALL_PATTERNS, RedactionPattern } from './redactionPatterns';

// Pre-compile all patterns once at module load
// Ensure all patterns have global flag for matchAll compatibility
export const COMPILED_PATTERNS: RedactionPattern[] = ALL_PATTERNS.map((pattern) => {
  let flags = pattern.regex.flags;
  // Ensure global flag is present for matchAll
  if (!flags.includes('g')) {
    flags += 'g';
  }
  return {
    ...pattern,
    regex: new RegExp(pattern.regex.source, flags),
  };
});

// Cache for dynamically created regexes
const regexCache = new Map<string, RegExp>();

export function getCompiledRegex(source: string, flags: string): RegExp {
  const key = `${source}:${flags}`;
  if (!regexCache.has(key)) {
    regexCache.set(key, new RegExp(source, flags));
  }
  return regexCache.get(key)!;
}

// Pattern priority: critical > high > medium > low
export const PRIORITIZED_PATTERNS = [...COMPILED_PATTERNS].sort((a, b) => {
  const severityOrder: Record<string, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return severityOrder[a.severity] - severityOrder[b.severity];
});

// Fast-path patterns (most common, run first)
export const FAST_PATH_PATTERNS = PRIORITIZED_PATTERNS.slice(0, 15);

