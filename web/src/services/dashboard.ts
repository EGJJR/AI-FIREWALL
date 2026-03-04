// Dashboard API service
import api from './api';

export interface DashboardMetrics {
  threatsBlocked: number;
  redactionsPerformed: number;
  piiRemoved: number;
  violationsPrevented: number;
  totalRequests: number;
  allowed: number;
  sanitized: number;
  blocked: number;
}

export interface DashboardResponse {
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
  usage: {
    totalTokens: number;
    totalCost: number;
    requestCount: number;
  };
  recentActivity: Array<{
    id: string;
    timestamp: number;
    endpoint: string;
    model: string;
    tokensUsed?: number;
    violations: number;
  }>;
}

export const dashboardService = {
  async getDashboard(): Promise<DashboardResponse> {
    const response = await api.get<DashboardResponse>('/api/user/dashboard');
    return response.data;
  },

  // Note: Use requestsService, policiesService, routingRulesService, insightsService instead

  // Note: Use logsService instead
};


