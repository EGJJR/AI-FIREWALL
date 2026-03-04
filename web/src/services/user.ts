import api from './api';

export interface ApiKey {
  id: string;
  name?: string;
  createdAt: number;
  lastUsedAt?: number;
  expiresAt?: number;
  isActive: boolean;
  key?: string; // Only present when creating
}

export interface UsageSummary {
  totalTokens: number;
  totalCost: number;
  requestCount: number;
}

export interface UsageRecord {
  id: string;
  companyId: string;
  requestId: string;
  endpoint: string;
  tokensUsed: number;
  costUsd: number;
  timestamp: number;
}

export interface DashboardData {
  company: {
    id: string;
    name: string;
    email?: string;
    tier: string;
    rateLimitMax: number;
    rateLimitWindow: number;
  };
  apiKeys: {
    total: number;
    active: number;
  };
  usage: UsageSummary;
  recentActivity: Array<{
    id: string;
    timestamp: number;
    endpoint: string;
    model: string;
    tokensUsed?: number;
    violations: number;
  }>;
}

export const userService = {
  async getApiKeys(): Promise<ApiKey[]> {
    const response = await api.get<ApiKey[]>('/api/user/api-keys');
    return response.data;
  },

  async createApiKey(name?: string, expiresInDays?: number): Promise<ApiKey> {
    const response = await api.post<ApiKey>('/api/user/api-keys', {
      name,
      expiresInDays,
    });
    return response.data;
  },

  async deleteApiKey(id: string): Promise<void> {
    await api.delete(`/api/user/api-keys/${id}`);
  },

  async getUsage(days?: number): Promise<{
    summary: UsageSummary;
    records: UsageRecord[];
  }> {
    const response = await api.get('/api/user/usage', {
      params: days ? { days } : {},
    });
    return response.data;
  },

  async getDashboard(): Promise<DashboardData> {
    const response = await api.get<DashboardData>('/api/user/dashboard');
    return response.data;
  },

  async upgradeTier(): Promise<{ message: string; company: DashboardData['company'] }> {
    const response = await api.post<{ message: string; company: DashboardData['company'] }>('/api/user/upgrade');
    return response.data;
  },
};

