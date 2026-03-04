// Routing Rules service
// Note: Routing rules endpoints may need to be implemented on the backend
import api from './api';
import type { RoutingRule } from '../types';

export const routingRulesService = {
  async getRoutingRules(): Promise<RoutingRule[]> {
    // TODO: Implement backend endpoint for routing rules
    // For now, return empty array - this will need backend implementation
    try {
      const response = await api.get<RoutingRule[]>('/api/user/routing-rules');
      return response.data;
    } catch (error: any) {
      // If endpoint doesn't exist yet, return empty array
      if (error.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },

  async createRoutingRule(rule: Omit<RoutingRule, 'id'>): Promise<RoutingRule> {
    const response = await api.post<RoutingRule>('/api/user/routing-rules', rule);
    return response.data;
  },

  async updateRoutingRule(id: string, updates: Partial<RoutingRule>): Promise<RoutingRule> {
    const response = await api.put<RoutingRule>(`/api/user/routing-rules/${id}`, updates);
    return response.data;
  },

  async deleteRoutingRule(id: string): Promise<void> {
    await api.delete(`/api/user/routing-rules/${id}`);
  },
};




