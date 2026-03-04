// Analytics page with charts
import { useMemo, useEffect } from 'react';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Dropdown,
} from '@carbon/react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useStore } from '../store/useStore';

export function Analytics() {
  const { requests, selectedTimeRange, setTimeRange, fetchRequests } = useStore();

  useEffect(() => {
    // Fetch requests on mount
    fetchRequests({ limit: 1000 });
  }, [fetchRequests]);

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

  // Cost per model
  const costPerModel = useMemo(() => {
    const modelCosts: Record<string, number> = {};
    requests.forEach((req) => {
      if (req.cost) {
        modelCosts[req.model] = (modelCosts[req.model] || 0) + req.cost;
      }
    });
    return Object.entries(modelCosts).map(([model, cost]) => ({
      model,
      cost: parseFloat(cost.toFixed(4)),
    }));
  }, [requests]);

  // Top endpoints
  const topEndpoints = useMemo(() => {
    const endpointCounts: Record<string, number> = {};
    requests.forEach((req) => {
      endpointCounts[req.endpoint] = (endpointCounts[req.endpoint] || 0) + 1;
    });
    return Object.entries(endpointCounts)
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [requests]);

  const COLORS = ['#0f62fe', '#8a3ffc', '#ff832b', '#24a148', '#da1e28'];

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <Heading>Analytics</Heading>
              <Dropdown
                id="time-range"
                titleText="Time Range"
                helperText="Select the time period for analytics"
                label="Time Range"
                items={[
                  { id: '1h', label: 'Last 1 hour' },
                  { id: '24h', label: 'Last 24 hours' },
                  { id: '7d', label: 'Last 7 days' },
                  { id: '30d', label: 'Last 30 days' },
                ]}
                selectedItem={{ id: selectedTimeRange, label: `Last ${selectedTimeRange}` }}
                onChange={({ selectedItem }) => {
                  if (selectedItem) {
                    setTimeRange(selectedItem.id as '1h' | '24h' | '7d' | '30d');
                  }
                }}
                style={{ width: '200px' }}
              />
            </div>

            {/* Total Requests Over Time */}
            <Tile>
              <Stack gap={4}>
                <Heading>Total Requests Over Time</Heading>
                <div style={{ height: '300px', width: '100%' }}>
                  <ResponsiveContainer>
                    <LineChart data={timeSeriesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" tickFormatter={(value) => new Date(value).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="allowed" stroke="#24a148" strokeWidth={2} name="Allowed" />
                      <Line type="monotone" dataKey="blocked" stroke="#da1e28" strokeWidth={2} name="Blocked" />
                      <Line type="monotone" dataKey="sanitized" stroke="#ff832b" strokeWidth={2} name="Sanitized" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Stack>
            </Tile>

            <Grid>
              {/* Redactions Over Time */}
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Redactions Over Time</Heading>
                    <div style={{ height: '250px', width: '100%' }}>
                      <ResponsiveContainer>
                        <BarChart data={timeSeriesData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="time" tickFormatter={(value) => new Date(value).toLocaleTimeString('en-US', { hour: '2-digit' })} />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="sanitized" fill="#ff832b" name="Redactions" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>

              {/* Violations Over Time */}
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Violations Over Time</Heading>
                    <div style={{ height: '250px', width: '100%' }}>
                      <ResponsiveContainer>
                        <BarChart data={timeSeriesData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="time" tickFormatter={(value) => new Date(value).toLocaleTimeString('en-US', { hour: '2-digit' })} />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="blocked" fill="#da1e28" name="Violations" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            <Grid>
              {/* Cost Per Model */}
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Cost Per Model</Heading>
                    <div style={{ height: '250px', width: '100%' }}>
                      <ResponsiveContainer>
                        <BarChart data={costPerModel}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="model" />
                          <YAxis />
                          <Tooltip formatter={(value: number) => `$${value.toFixed(4)}`} />
                          <Bar dataKey="cost" fill="#0f62fe" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>

              {/* Violation Breakdown */}
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Violation Breakdown</Heading>
                    <div style={{ height: '250px', width: '100%' }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={violationBreakdown}
                            dataKey="count"
                            nameKey="type"
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            label
                          >
                            {violationBreakdown.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            {/* Top Endpoints */}
            <Tile>
              <Stack gap={4}>
                <Heading>Top Endpoints</Heading>
                <div style={{ height: '300px', width: '100%' }}>
                  <ResponsiveContainer>
                    <BarChart data={topEndpoints} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="endpoint" type="category" width={200} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8a3ffc" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Stack>
            </Tile>
          </Stack>
        </Column>
      </Grid>
    </div>
  );
}

