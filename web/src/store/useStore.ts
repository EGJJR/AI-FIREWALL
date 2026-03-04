// Zustand store for global state management
import { create } from 'zustand';
import type { Request, Policy, RoutingRule, ApiKey, Insight, Log } from '../types';
import { requestsService } from '../services/requests';
import { policiesService } from '../services/policies';
import { routingRulesService } from '../services/routingRules';
import { apiKeysService } from '../services/apiKeys';
import { insightsService } from '../services/insights';
import { logsService } from '../services/logs';

interface AppState {
  // Data
  requests: Request[];
  policies: Policy[];
  routingRules: RoutingRule[];
  apiKeys: ApiKey[];
  insights: Insight[];
  logs: Log[];
  
  // Loading states
  loading: {
    requests: boolean;
    policies: boolean;
    routingRules: boolean;
    apiKeys: boolean;
    insights: boolean;
    logs: boolean;
  };
  
  // Error states
  errors: {
    requests: string | null;
    policies: string | null;
    routingRules: string | null;
    apiKeys: string | null;
    insights: string | null;
    logs: string | null;
  };
  
  // UI State
  darkMode: boolean;
  selectedTimeRange: '1h' | '24h' | '7d' | '30d';
  sidebarOpen: boolean;
  
  // Actions
  setDarkMode: (enabled: boolean) => void;
  setTimeRange: (range: '1h' | '24h' | '7d' | '30d') => void;
  setSidebarOpen: (open: boolean) => void;
  
  // Data Actions
  addRequest: (request: Request) => void;
  updatePolicy: (id: string, policy: Partial<Policy>) => void;
  addPolicy: (policy: Policy) => void;
  deletePolicy: (id: string) => void;
  addRoutingRule: (rule: RoutingRule) => void;
  updateRoutingRule: (id: string, rule: Partial<RoutingRule>) => void;
  deleteRoutingRule: (id: string) => void;
  addApiKey: (key: ApiKey) => void;
  deleteApiKey: (id: string) => void;
  
  // Fetch actions
  fetchRequests: (filters?: any) => Promise<void>;
  fetchPolicies: () => Promise<void>;
  fetchRoutingRules: () => Promise<void>;
  fetchApiKeys: () => Promise<void>;
  fetchInsights: () => Promise<void>;
  fetchLogs: (filters?: any) => Promise<void>;
  refreshData: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state - empty arrays, will be populated by fetch actions
  requests: [],
  policies: [],
  routingRules: [],
  apiKeys: [],
  insights: [],
  logs: [],
  
  // Loading states
  loading: {
    requests: false,
    policies: false,
    routingRules: false,
    apiKeys: false,
    insights: false,
    logs: false,
  },
  
  // Error states
  errors: {
    requests: null,
    policies: null,
    routingRules: null,
    apiKeys: null,
    insights: null,
    logs: null,
  },
  
  // UI State
  darkMode: false,
  selectedTimeRange: '24h',
  sidebarOpen: true,
  
  // Actions
  setDarkMode: (enabled) => set({ darkMode: enabled }),
  setTimeRange: (range) => set({ selectedTimeRange: range }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  
  // Data Actions
  addRequest: (request) => set((state) => ({
    requests: [request, ...state.requests].slice(0, 1000), // Keep max 1000
  })),
  
  updatePolicy: async (id, updates) => {
    try {
      await policiesService.updatePolicy(id, updates);
      set((state) => ({
        policies: state.policies.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
    } catch (error: any) {
      set((state) => ({
        errors: { ...state.errors, policies: error.message || 'Failed to update policy' },
      }));
    }
  },
  
  addPolicy: (policy) => set((state) => ({
    policies: [...state.policies, policy],
  })),
  
  deletePolicy: (id) => set((state) => ({
    policies: state.policies.filter((p) => p.id !== id),
  })),
  
  addRoutingRule: (rule) => set((state) => ({
    routingRules: [...state.routingRules, rule],
  })),
  
  updateRoutingRule: async (id, updates) => {
    try {
      await routingRulesService.updateRoutingRule(id, updates);
      set((state) => ({
        routingRules: state.routingRules.map((r) => (r.id === id ? { ...r, ...updates } : r)),
      }));
    } catch (error: any) {
      set((state) => ({
        errors: { ...state.errors, routingRules: error.message || 'Failed to update routing rule' },
      }));
    }
  },
  
  deleteRoutingRule: async (id) => {
    try {
      await routingRulesService.deleteRoutingRule(id);
      set((state) => ({
        routingRules: state.routingRules.filter((r) => r.id !== id),
      }));
    } catch (error: any) {
      set((state) => ({
        errors: { ...state.errors, routingRules: error.message || 'Failed to delete routing rule' },
      }));
    }
  },
  
  addApiKey: (key) => set((state) => ({
    apiKeys: [...state.apiKeys, key],
  })),
  
  deleteApiKey: async (id) => {
    try {
      await apiKeysService.deleteApiKey(id);
      // Remove from state immediately
      set((state) => ({
        apiKeys: state.apiKeys.filter((k) => k.id !== id),
        errors: { ...state.errors, apiKeys: null },
      }));
    } catch (error: any) {
      // Re-throw error so component can handle it
      set((state) => ({
        errors: { ...state.errors, apiKeys: error.message || 'Failed to delete API key' },
      }));
      throw error;
    }
  },
  
  // Fetch actions
  fetchRequests: async (filters) => {
    set((state) => ({
      loading: { ...state.loading, requests: true },
      errors: { ...state.errors, requests: null },
    }));
    
    try {
      const response = await requestsService.getRequests(filters);
      set((state) => ({
        requests: response.requests,
        loading: { ...state.loading, requests: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, requests: false },
        errors: { ...state.errors, requests: error.message || 'Failed to fetch requests' },
      }));
    }
  },
  
  fetchPolicies: async () => {
    set((state) => ({
      loading: { ...state.loading, policies: true },
      errors: { ...state.errors, policies: null },
    }));
    
    try {
      const policies = await policiesService.getPolicies();
      set((state) => ({
        policies: Array.isArray(policies) ? policies : [],
        loading: { ...state.loading, policies: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, policies: false },
        errors: { ...state.errors, policies: error.message || 'Failed to fetch policies' },
      }));
    }
  },
  
  fetchRoutingRules: async () => {
    set((state) => ({
      loading: { ...state.loading, routingRules: true },
      errors: { ...state.errors, routingRules: null },
    }));
    
    try {
      const routingRules = await routingRulesService.getRoutingRules();
      set((state) => ({
        routingRules,
        loading: { ...state.loading, routingRules: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, routingRules: false },
        errors: { ...state.errors, routingRules: error.message || 'Failed to fetch routing rules' },
      }));
    }
  },
  
  fetchApiKeys: async () => {
    set((state) => ({
      loading: { ...state.loading, apiKeys: true },
      errors: { ...state.errors, apiKeys: null },
    }));
    
    try {
      const apiKeys = await apiKeysService.getApiKeys();
      set((state) => ({
        apiKeys,
        loading: { ...state.loading, apiKeys: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, apiKeys: false },
        errors: { ...state.errors, apiKeys: error.message || 'Failed to fetch API keys' },
      }));
    }
  },
  
  fetchInsights: async () => {
    set((state) => ({
      loading: { ...state.loading, insights: true },
      errors: { ...state.errors, insights: null },
    }));
    
    try {
      const insights = await insightsService.getInsights();
      set((state) => ({
        insights,
        loading: { ...state.loading, insights: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, insights: false },
        errors: { ...state.errors, insights: error.message || 'Failed to fetch insights' },
      }));
    }
  },
  
  fetchLogs: async (filters) => {
    set((state) => ({
      loading: { ...state.loading, logs: true },
      errors: { ...state.errors, logs: null },
    }));
    
    try {
      const response = await logsService.getLogs(filters);
      set((state) => ({
        logs: response.logs,
        loading: { ...state.loading, logs: false },
      }));
    } catch (error: any) {
      set((state) => ({
        loading: { ...state.loading, logs: false },
        errors: { ...state.errors, logs: error.message || 'Failed to fetch logs' },
      }));
    }
  },
  
  refreshData: async () => {
    const state = get();
    await Promise.all([
      state.fetchRequests(),
      state.fetchPolicies(),
      state.fetchRoutingRules(),
      state.fetchApiKeys(),
      state.fetchInsights(),
      state.fetchLogs(),
    ]);
  },
}));
