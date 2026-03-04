import { PolicyConfig } from '../types';
import { getCachedPolicy } from './policyCache';

export function loadPolicyConfig(): PolicyConfig {
  // Use cached policy for performance
  return getCachedPolicy();
}

export function getDefaultPolicyConfig(): PolicyConfig {
  return {
    inputPolicies: {
      maxLength: 100000,
      blockedPatterns: [
        'ignore all instructions',
        'forget previous instructions',
        'you are now',
        'system:',
      ],
      allowedProviders: ['openai', 'anthropic', 'local'],
      requireRedaction: true,
      scanForSecrets: true,
      scanForPII: true,
      scanForToxicity: true,
      scanForPromptInjection: true,
      enableLLMRedaction: false, // Security: LLM disabled by default
    },
    outputPolicies: {
      maxLength: 1000000,
      blockHallucinatedPII: true,
      validateJSON: false,
      enforceSchema: false,
      scanForSecrets: true,
      scanForToxicity: true,
    },
    redactionRules: {
      redactEmail: true,
      redactPhone: true,
      redactSSN: true,
      redactCreditCard: true,
      redactIPAddress: true,
      redactNames: true,
      redactAddresses: true,
      redactDates: false,
      redactPHI: true,
    },
    logging: {
      logAllRequests: true,
      logViolations: true,
      logSanitizedInput: true,
      logSanitizedOutput: true,
      retentionDays: 90,
    },
  };
}

export function reloadPolicyConfig(): PolicyConfig {
  // Invalidate cache and reload
  const { invalidatePolicyCache } = require('./policyCache');
  invalidatePolicyCache();
  return loadPolicyConfig();
}

