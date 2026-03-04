// Logs API service
import api from './api';
import type { Log } from '../types';

export interface LogsFilters {
  level?: 'info' | 'warn' | 'error' | 'debug';
  category?: 'system' | 'security' | 'api';
  search?: string;
  limit?: number;
  offset?: number;
  startTime?: number;
  endTime?: number;
}

export interface LogsResponse {
  logs: Log[];
  count: number;
  limit: number;
  offset: number;
}

export const logsService = {
  async getLogs(filters?: LogsFilters): Promise<LogsResponse> {
    const response = await api.get<LogsResponse>('/v1/logs', {
      params: {
        limit: filters?.limit || 100,
        offset: filters?.offset || 0,
        startTime: filters?.startTime,
        endTime: filters?.endTime,
      },
    });

    // Transform audit logs to Log format
    const logs: Log[] = (response.data.logs || []).map((log: any) => ({
      id: log.id,
      timestamp: log.timestamp,
      level: log.level || 'info',
      category: log.category || 'system',
      message: log.message || JSON.stringify(log),
      metadata: log.metadata || {
        requestId: log.request_id,
        companyId: log.company_id,
        endpoint: log.endpoint,
        model: log.model,
      },
    }));

    // Apply client-side filters
    let filtered = logs;
    if (filters?.level) {
      filtered = filtered.filter((l) => l.level === filters.level);
    }
    if (filters?.category) {
      filtered = filtered.filter((l) => l.category === filters.category);
    }
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.message.toLowerCase().includes(searchLower) ||
          l.metadata?.requestId?.toLowerCase().includes(searchLower)
      );
    }

    return {
      logs: filtered,
      count: filtered.length,
      limit: filters?.limit || 100,
      offset: filters?.offset || 0,
    };
  },

  async getLogById(id: string): Promise<Log | null> {
    try {
      const response = await api.get(`/v1/logs/${id}`);
      const log = response.data;

      return {
        id: log.id,
        timestamp: log.timestamp,
        level: log.level || 'info',
        category: log.category || 'system',
        message: log.message || JSON.stringify(log),
        metadata: log.metadata || {
          requestId: log.request_id,
          companyId: log.company_id,
          endpoint: log.endpoint,
          model: log.model,
        },
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
};




