// Requests API service
import api from './api';
import type { Request } from '../types';

export interface RequestsFilters {
  model?: string;
  status?: 'allowed' | 'sanitized' | 'blocked' | 'violations_detected' | 'safe';
  violationType?: string;
  endpoint?: string;
  sourceIp?: string;
  limit?: number;
  offset?: number;
  startTime?: number;
  endTime?: number;
}

export interface RequestsResponse {
  requests: Request[];
  count: number;
  limit: number;
  offset: number;
}

export const requestsService = {
  async getRequests(filters?: RequestsFilters): Promise<RequestsResponse> {
    const response = await api.get<{ logs: any[]; count: number; limit: number; offset: number }>('/v1/logs', {
      params: {
        limit: filters?.limit || 100,
        offset: filters?.offset || 0,
        startTime: filters?.startTime,
        endTime: filters?.endTime,
      },
    });

    // Transform audit logs to Request format
    const requests: Request[] = (response.data.logs || []).map((log: any) => {
      // Calculate redaction count
      let redactionCount = 0;
      if (log.endpoint === '/v1/analyze') {
        // For analyze endpoint, try multiple methods to get redaction count
        // Method 1: Check if redaction count is stored in violation metadata
        const firstViolation = log.violations?.[0];
        if (firstViolation?._redactionCount !== undefined && firstViolation._redactionCount > 0) {
          redactionCount = firstViolation._redactionCount;
        } else {
          // Method 2: Count redaction tokens in the sanitized input
          // Tokens are in format: TYPE_001, TYPE_002, etc. (e.g., EMAIL_001, PERSON_002)
          // Only count if the text is different from original (redaction was performed)
          const tokenPattern = /\b[A-Z_]+_\d{3}\b/g;
          const matches = log.sanitized_input?.match(tokenPattern) || [];
          redactionCount = matches.length;
        }
      } else {
        // For other endpoints, count violations that were redacted
        redactionCount = log.violations?.filter((v: any) => v.redacted).length || 0;
      }

      return {
        id: log.id,
        timestamp: log.timestamp && !isNaN(log.timestamp) ? Number(log.timestamp) : Date.now(),
        endpoint: log.endpoint || '/v1/chat/completions',
        model: log.endpoint === '/v1/analyze' && log.model === 'analysis' ? 'analysis' : (log.model || 'unknown'),
        tokens: log.endpoint === '/v1/analyze' ? null : (log.tokensUsed || 0), // null for analyze endpoint
        redactions: redactionCount,
        violations: (log.violations || []).map((v: any) => ({
          type: v.type || 'pii',
          severity: v.severity || 'medium',
          detected: v.detected || v.message || 'Violation detected',
          redacted: v.redacted,
          confidence: v.confidence || 80,
        })),
        status: (() => {
          // For /v1/analyze endpoint, it's analysis-only (never actually blocks)
          if (log.endpoint === '/v1/analyze') {
            return log.violations?.length > 0 ? 'violations_detected' : 'safe';
          }
          // For other endpoints, determine if actually blocked
          if (log.violations?.length > 0) {
            return log.violations.some((v: any) => v.severity === 'critical' || v.severity === 'high')
              ? 'blocked'
              : 'sanitized';
          }
          return 'allowed';
        })(),
        sourceIp: log.sourceIp || '0.0.0.0',
        cost: log.cost || 0,
        requestBody: log.sanitized_input ? JSON.stringify(log.sanitized_input) : undefined,
      };
    });

    // Apply client-side filters
    let filtered = requests;
    if (filters?.model) {
      filtered = filtered.filter((r) => r.model === filters.model);
    }
    if (filters?.status) {
      filtered = filtered.filter((r) => r.status === filters.status);
    }
    if (filters?.violationType) {
      filtered = filtered.filter((r) =>
        r.violations.some((v) => v.type === filters.violationType)
      );
    }
    if (filters?.endpoint) {
      filtered = filtered.filter((r) => r.endpoint.includes(filters.endpoint!));
    }
    if (filters?.sourceIp) {
      filtered = filtered.filter((r) => r.sourceIp.includes(filters.sourceIp!));
    }

    return {
      requests: filtered,
      count: filtered.length,
      limit: filters?.limit || 100,
      offset: filters?.offset || 0,
    };
  },

  async getRequestById(id: string): Promise<Request | null> {
    try {
      const response = await api.get(`/v1/logs/${id}`);
      const log = response.data;

      return {
        id: log.id,
        timestamp: log.timestamp && !isNaN(log.timestamp) ? Number(log.timestamp) : Date.now(),
        endpoint: log.endpoint || '/v1/chat/completions',
        model: log.endpoint === '/v1/analyze' && log.model === 'analysis' ? 'analysis' : (log.model || 'unknown'),
        tokens: log.endpoint === '/v1/analyze' ? null : (log.tokensUsed || 0),
        redactions: (() => {
          if (log.endpoint === '/v1/analyze') {
            const tokenPattern = /\b[A-Z_]+_\d{3}\b/g;
            const matches = log.sanitized_input?.match(tokenPattern) || [];
            return matches.length;
          }
          return log.violations?.filter((v: any) => v.redacted).length || 0;
        })(),
        violations: (log.violations || []).map((v: any) => ({
          type: v.type || 'pii',
          severity: v.severity || 'medium',
          detected: v.detected || v.message || 'Violation detected',
          redacted: v.redacted,
          confidence: v.confidence || 80,
        })),
        status: (() => {
          // For /v1/analyze endpoint, it's analysis-only (never actually blocks)
          if (log.endpoint === '/v1/analyze') {
            return log.violations?.length > 0 ? 'violations_detected' : 'safe';
          }
          // For other endpoints, determine if actually blocked
          if (log.violations?.length > 0) {
            return log.violations.some((v: any) => v.severity === 'critical' || v.severity === 'high')
              ? 'blocked'
              : 'sanitized';
          }
          return 'allowed';
        })(),
        sourceIp: log.sourceIp || '0.0.0.0',
        cost: log.cost || 0,
        requestBody: log.sanitized_input ? JSON.stringify(log.sanitized_input) : undefined,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
};

