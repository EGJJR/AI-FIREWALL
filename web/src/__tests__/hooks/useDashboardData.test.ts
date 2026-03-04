import { renderHook } from '@testing-library/react';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useStore } from '../../store/useStore';
import { createTestRequest, createTestViolation, createTestInsight } from '../utils/testData';

// Mock the store
jest.mock('../../store/useStore');

describe('useDashboardData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calculates metrics correctly', () => {
    const requests = [
      createTestRequest({ status: 'allowed', violations: [] }),
      createTestRequest({ status: 'blocked', violations: [createTestViolation()] }),
      createTestRequest({ status: 'sanitized', violations: [createTestViolation()], redactions: 2 }),
    ];

    (useStore as unknown as jest.Mock).mockReturnValue({
      requests,
      selectedTimeRange: '24h',
      insights: [],
    });

    const { result } = renderHook(() => useDashboardData());

    expect(result.current.metrics).toEqual({
      threatsBlocked: 1,
      redactionsPerformed: 2,
      piiRemoved: 2, // 2 violations with pii type
      violationsPrevented: 2,
      totalRequests: 3,
      allowed: 1,
      sanitized: 1,
      blocked: 1,
    });
  });

  it('generates time series data from requests', () => {
    const now = Date.now();
    const requests = [
      createTestRequest({ timestamp: now - 1000 * 60 * 10, status: 'allowed' }),
      createTestRequest({ timestamp: now - 1000 * 60 * 5, status: 'blocked' }),
    ];

    (useStore as unknown as jest.Mock).mockReturnValue({
      requests,
      selectedTimeRange: '24h',
      insights: [],
    });

    const { result } = renderHook(() => useDashboardData());

    expect(result.current.timeSeriesData).toHaveLength(24);
    expect(result.current.timeSeriesData[0]).toHaveProperty('time');
    expect(result.current.timeSeriesData[0]).toHaveProperty('allowed');
    expect(result.current.timeSeriesData[0]).toHaveProperty('blocked');
    expect(result.current.timeSeriesData[0]).toHaveProperty('sanitized');
  });

  it('calculates violation breakdown from requests', () => {
    const requests = [
      createTestRequest({ violations: [createTestViolation({ type: 'pii' })] }),
      createTestRequest({ violations: [createTestViolation({ type: 'phi' })] }),
      createTestRequest({ violations: [createTestViolation({ type: 'secrets' })] }),
    ];

    (useStore as unknown as jest.Mock).mockReturnValue({
      requests,
      selectedTimeRange: '24h',
      insights: [],
    });

    const { result } = renderHook(() => useDashboardData());

    expect(result.current.violationBreakdown.length).toBeGreaterThan(0);
    const piiCount = result.current.violationBreakdown.find((v) => v.type === 'PII')?.count || 0;
    expect(piiCount).toBeGreaterThan(0);
  });

  it('sorts insights by timestamp', () => {
    const now = Date.now();
    const insights = [
      createTestInsight({ timestamp: now - 1000 * 60 * 30 }),
      createTestInsight({ timestamp: now - 1000 * 60 * 10 }),
      createTestInsight({ timestamp: now - 1000 * 60 * 5 }),
    ];

    (useStore as unknown as jest.Mock).mockReturnValue({
      requests: [],
      selectedTimeRange: '24h',
      insights,
    });

    const { result } = renderHook(() => useDashboardData());

    expect(result.current.recentInsights).toHaveLength(3);
    expect(result.current.recentInsights[0].timestamp).toBeGreaterThan(
      result.current.recentInsights[1].timestamp
    );
  });
});

