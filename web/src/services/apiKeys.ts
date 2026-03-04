// API Keys service
import api from './api';
import type { ApiKey } from '../types';

export interface CreateApiKeyRequest {
  name?: string;
  expiresInDays?: number;
}

export interface CreateApiKeyResponse extends ApiKey {
  key: string; // Only shown once on creation
}

export const apiKeysService = {
  async getApiKeys(): Promise<ApiKey[]> {
    const response = await api.get<ApiKey[]>('/api/user/api-keys');
    
    // Transform API response to match ApiKey type
    // Filter out inactive keys (deleted keys are deactivated, not removed)
    return response.data
      .filter((key: any) => key.isActive !== false) // Only show active keys
      .map((key: any) => {
      // Safely convert timestamps
      let createdAt = Date.now();
      if (key.createdAt) {
        const ts = typeof key.createdAt === 'string' ? Date.parse(key.createdAt) : Number(key.createdAt);
        if (!isNaN(ts) && isFinite(ts)) {
          createdAt = ts;
        }
      }
      
      let lastUsedAt: number | undefined = undefined;
      if (key.lastUsedAt) {
        const ts = typeof key.lastUsedAt === 'string' ? Date.parse(key.lastUsedAt) : Number(key.lastUsedAt);
        if (!isNaN(ts) && isFinite(ts)) {
          lastUsedAt = ts;
        }
      }
      
      return {
        id: key.id,
        name: key.name || 'Unnamed Key',
        key: key.key || '***hidden***', // Keys are not returned after creation
        createdAt,
        lastUsedAt,
        isActive: key.isActive !== false,
        usageCount: 0, // These would come from usage tracking
        requestsCount: 0,
        tokensUsed: 0,
      };
    });
  },

  async createApiKey(data: CreateApiKeyRequest): Promise<CreateApiKeyResponse> {
    const response = await api.post<any>('/api/user/api-keys', data);
    const keyData = response.data;
    
    // Normalize timestamps
    let createdAt = Date.now();
    if (keyData.createdAt) {
      const ts = typeof keyData.createdAt === 'string' ? Date.parse(keyData.createdAt) : Number(keyData.createdAt);
      if (!isNaN(ts) && isFinite(ts)) {
        createdAt = ts;
      }
    }
    
    let lastUsedAt: number | undefined = undefined;
    if (keyData.lastUsedAt) {
      const ts = typeof keyData.lastUsedAt === 'string' ? Date.parse(keyData.lastUsedAt) : Number(keyData.lastUsedAt);
      if (!isNaN(ts) && isFinite(ts)) {
        lastUsedAt = ts;
      }
    }
    
    return {
      id: keyData.id,
      name: keyData.name || 'Unnamed Key',
      key: keyData.key || '',
      createdAt,
      lastUsedAt,
      isActive: keyData.isActive !== false,
      usageCount: keyData.usageCount || 0,
      requestsCount: keyData.requestsCount || 0,
      tokensUsed: keyData.tokensUsed || 0,
    };
  },

  async deleteApiKey(id: string): Promise<void> {
    try {
      const response = await api.delete(`/api/user/api-keys/${id}`);
      console.log('Delete API response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Delete API error:', error.response?.data || error.message);
      throw error;
    }
  },
};

