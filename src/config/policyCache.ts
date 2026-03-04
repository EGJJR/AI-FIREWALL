// Policy configuration cache
// Avoids file I/O on every request

import { PolicyConfig } from '../types';
import { readFileSync } from 'fs';
import { join } from 'path';
import env from './env';
import { getDefaultPolicyConfig } from './policy';

let cachedPolicy: PolicyConfig | null = null;
let policyLoadTime = 0;
const POLICY_CACHE_TTL = 60000; // 1 minute cache

export function getCachedPolicy(): PolicyConfig {
  const now = Date.now();
  
  // Return cached if still valid
  if (cachedPolicy && (now - policyLoadTime) < POLICY_CACHE_TTL) {
    return cachedPolicy;
  }
  
  // Load and cache
  try {
    const policyPath = join(process.cwd(), env.POLICY_FILE_PATH);
    const policyData = readFileSync(policyPath, 'utf-8');
    cachedPolicy = JSON.parse(policyData) as PolicyConfig;
    policyLoadTime = now;
    return cachedPolicy;
  } catch (error) {
    console.warn('Failed to load policy config, using defaults:', error);
    cachedPolicy = getDefaultPolicyConfig();
    policyLoadTime = now;
    return cachedPolicy;
  }
}

export function invalidatePolicyCache(): void {
  cachedPolicy = null;
  policyLoadTime = 0;
}




