// Custom hook for dashboard data calculations
import { useMemo } from 'react';
import { useStore } from '../store/useStore';

export const useDashboardData = () => {
  const { requests, selectedTimeRange, insights } = useStore();

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalRequests = requests.length;
    const blocked = requests.filter((r) => r.status === 'blocked').length;
    const sanitized = requests.filter((r) => r.status === 'sanitized').length;
    const allowed = requests.filter((r) => r.status === 'allowed').length;
    const totalRedactions = requests.reduce((sum, r) => sum + r.redactions, 0);
    const totalViolations = requests.reduce((sum, r) => sum + r.violations.length, 0);
    const totalPII = requests.reduce(
      (sum, r) => sum + r.violations.filter((v) => v.type === 'pii' || v.type === 'phi').length,
      0
    );

    return {
      threatsBlocked: blocked,
      redactionsPerformed: totalRedactions,
      piiRemoved: totalPII,
      violationsPrevented: totalViolations,
      totalRequests,
      allowed,
      sanitized,
      blocked,
    };
  }, [requests]);

  // Generate time series data from actual requests
  const timeSeriesData = useMemo(() => {
    const hoursMap = { '1h': 1, '24h': 24, '7d': 168, '30d': 720 };
    const hours = hoursMap[selectedTimeRange];
    const now = Date.now();
    const startTime = now - hours * 60 * 60 * 1000;
    const interval = (hours * 60 * 60 * 1000) / 24; // 24 data points
    
    const data = [];
    for (let i = 0; i < 24; i++) {
      const timestamp = startTime + i * interval;
      const endTimestamp = timestamp + interval;
      
      const requestsInInterval = requests.filter(
        (r) => r.timestamp >= timestamp && r.timestamp < endTimestamp
      );
      
      data.push({
        time: new Date(timestamp).toISOString(),
        timestamp,
        allowed: requestsInInterval.filter((r) => r.status === 'allowed').length,
        blocked: requestsInInterval.filter((r) => r.status === 'blocked').length,
        sanitized: requestsInInterval.filter((r) => r.status === 'sanitized').length,
      });
    }
    
    return data;
  }, [requests, selectedTimeRange]);

  // Calculate violation breakdown from actual requests
  const violationBreakdown = useMemo(() => {
    const breakdown: Record<string, number> = {};
    
    requests.forEach((request) => {
      request.violations.forEach((violation) => {
        const type = violation.type.toUpperCase().replace('_', ' ');
        breakdown[type] = (breakdown[type] || 0) + 1;
      });
    });
    
    return Object.entries(breakdown).map(([type, count]) => ({ type, count }));
  }, [requests]);

  // Get recent insights
  const recentInsights = useMemo(() => {
    return insights.slice(0, 5).sort((a, b) => b.timestamp - a.timestamp);
  }, [insights]);

  return {
    metrics,
    timeSeriesData,
    violationBreakdown,
    recentInsights,
  };
};


