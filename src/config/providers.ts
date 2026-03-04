import { readFileSync } from 'fs';
import { join } from 'path';
import { ProviderConfig } from '../types';

let providerConfigs: Record<string, ProviderConfig> | null = null;

export function loadProviderConfigs(): Record<string, ProviderConfig> {
  if (providerConfigs) {
    return providerConfigs;
  }

  try {
    const providerPath = join(process.cwd(), 'config/providers.json');
    const providerData = readFileSync(providerPath, 'utf-8');
    providerConfigs = JSON.parse(providerData) as Record<string, ProviderConfig>;
    return providerConfigs;
  } catch (error) {
    console.error('Failed to load provider configs, using defaults:', error);
    return getDefaultProviderConfigs();
  }
}

export function getDefaultProviderConfigs(): Record<string, ProviderConfig> {
  return {
    openai: {
      enabled: true,
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4',
      timeout: 30000,
      maxRetries: 3,
    },
    anthropic: {
      enabled: true,
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-3-opus-20240229',
      timeout: 30000,
      maxRetries: 3,
    },
    local: {
      enabled: false,
      baseUrl: 'http://localhost:11434',
      defaultModel: 'llama2',
      timeout: 60000,
      maxRetries: 1,
    },
  };
}

export function getProviderConfig(provider: string): ProviderConfig | null {
  const configs = loadProviderConfigs();
  return configs[provider] || null;
}

