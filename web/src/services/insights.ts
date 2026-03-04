// Insights service
// Note: Insights may be computed from dashboard data or have a dedicated endpoint
import api from './api';
import type { Insight } from '../types';

export const insightsService = {
  async getInsights(): Promise<Insight[]> {
    // Insights could come from dashboard endpoint or a dedicated insights endpoint
    // For now, return empty array - this may need backend implementation
    try {
      const response = await api.get<Insight[]>('/api/user/insights');
      return response.data;
    } catch (error: any) {
      // If endpoint doesn't exist yet, return empty array
      if (error.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },
};




