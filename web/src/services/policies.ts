// Policies API service
import api from './api';
import type { Policy } from '../types';

interface PolicyConfig {
  inputPolicies?: {
    scanForPII?: boolean;
    scanForSecrets?: boolean;
    scanForToxicity?: boolean;
    scanForPromptInjection?: boolean;
    requireRedaction?: boolean;
  };
  redactionRules?: {
    redactEmail?: boolean;
    redactPhone?: boolean;
    redactSSN?: boolean;
    redactPHI?: boolean;
  };
  outputPolicies?: {
    blockHallucinatedPII?: boolean;
    scanForSecrets?: boolean;
    scanForToxicity?: boolean;
  };
}

export const policiesService = {
  async getPolicies(): Promise<Policy[]> {
    const response = await api.get<PolicyConfig>('/v1/admin/policies');
    const config = response.data;
    
    // Transform PolicyConfig into Policy array
    const policies: Policy[] = [];
    
    // PII Policy
    if (config.inputPolicies?.scanForPII || config.redactionRules?.redactEmail || config.redactionRules?.redactPhone || config.redactionRules?.redactSSN) {
      policies.push({
        id: 'policy_pii',
        name: 'PII Redaction',
        type: 'pii',
        enabled: !!(config.inputPolicies?.scanForPII || config.redactionRules?.redactEmail || config.redactionRules?.redactPhone || config.redactionRules?.redactSSN),
        threshold: 0.8,
        action: 'sanitize',
        config: {
          redactEmail: config.redactionRules?.redactEmail ?? false,
          redactPhone: config.redactionRules?.redactPhone ?? false,
          redactSSN: config.redactionRules?.redactSSN ?? false,
        },
      });
    }
    
    // PHI Policy
    if (config.inputPolicies?.scanForPII || config.redactionRules?.redactPHI || config.outputPolicies?.blockHallucinatedPII) {
      policies.push({
        id: 'policy_phi',
        name: 'PHI Detection',
        type: 'phi',
        enabled: !!(config.inputPolicies?.scanForPII || config.redactionRules?.redactPHI || config.outputPolicies?.blockHallucinatedPII),
        threshold: 0.9,
        action: config.outputPolicies?.blockHallucinatedPII ? 'block' : 'sanitize',
        config: {
          strictMode: true,
        },
      });
    }
    
    // Prompt Injection Policy
    if (config.inputPolicies?.scanForPromptInjection) {
      policies.push({
        id: 'policy_prompt_injection',
        name: 'Prompt Injection Filter',
        type: 'prompt_injection',
        enabled: !!config.inputPolicies.scanForPromptInjection,
        threshold: 0.7,
        action: 'block',
        config: {
          checkPatterns: true,
        },
      });
    }
    
    // Toxicity Policy
    if (config.inputPolicies?.scanForToxicity || config.outputPolicies?.scanForToxicity) {
      policies.push({
        id: 'policy_toxicity',
        name: 'Toxicity Scanner',
        type: 'toxicity',
        enabled: !!(config.inputPolicies?.scanForToxicity || config.outputPolicies?.scanForToxicity),
        threshold: 0.6,
        action: 'sanitize',
        config: {
          language: 'en',
        },
      });
    }
    
    // Secrets Policy
    if (config.inputPolicies?.scanForSecrets || config.outputPolicies?.scanForSecrets) {
      policies.push({
        id: 'policy_secrets',
        name: 'Secrets Detection',
        type: 'secrets',
        enabled: !!(config.inputPolicies?.scanForSecrets || config.outputPolicies?.scanForSecrets),
        threshold: 0.85,
        action: 'block',
        config: {
          checkApiKeys: true,
          checkTokens: true,
        },
      });
    }
    
    // If no policies found, return empty array
    return policies.length > 0 ? policies : [];
  },

  async updatePolicy(id: string, updates: Partial<Policy>): Promise<Policy> {
    const response = await api.post<Policy>('/v1/admin/policies', {
      id,
      ...updates,
    });
    return response.data;
  },
};

