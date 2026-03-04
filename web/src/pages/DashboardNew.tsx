// New comprehensive Dashboard page
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Tag,
  Button,
  Modal,
  Form,
  TextArea,
  FormGroup,
  CodeSnippet,
  Dropdown,
} from '@carbon/react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Security,
  CheckmarkFilled,
  WarningFilled,
  ErrorFilled,
  Settings,
  View,
  Document,
  Key,
  Renew,
} from '@carbon/icons-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';
import styles from './DashboardNew.module.scss';

export function DashboardNew() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  // Use hooks normally - they should handle errors internally
  const { metrics, timeSeriesData, violationBreakdown, recentInsights } = useDashboardData();
  const { selectedTimeRange, setTimeRange, darkMode, requests, policies, refreshData } = useStore();

  const [showTestModal, setShowTestModal] = useState(false);
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  const { fetchRequests, fetchPolicies, fetchInsights } = useStore();

  useEffect(() => {
    // Fetch data on mount
    const loadData = async () => {
      setLoading(true);
      try {
        await Promise.all([
          fetchRequests({ limit: 200 }),
          fetchPolicies(),
          fetchInsights(),
        ]);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [fetchRequests, fetchPolicies, fetchInsights]);

  const timeRanges = [
    { label: '1h', value: '1h' as const },
    { label: '24h', value: '24h' as const },
    { label: '7d', value: '7d' as const },
    { label: '30d', value: '30d' as const },
  ];


  // Metrics for the card
  const metricsData = [
    {
      label: 'Threats Blocked',
      value: metrics.threatsBlocked.toLocaleString(),
      trend: '+12.5%',
      icon: Security,
      color: '#da1e28',
    },
    {
      label: 'Redactions Performed',
      value: metrics.redactionsPerformed.toLocaleString(),
      trend: '+8.3%',
      icon: CheckmarkFilled,
      color: '#ff832b',
    },
    {
      label: 'PII Removed',
      value: metrics.piiRemoved.toLocaleString(),
      trend: '+15.2%',
      icon: WarningFilled,
      color: '#f1c21b',
    },
    {
      label: 'Violations Prevented',
      value: metrics.violationsPrevented.toLocaleString(),
      trend: '+9.7%',
      icon: ErrorFilled,
      color: '#24a148',
    },
  ];

  // Recent activity data
  const recentActivity = requests.slice(0, 10);

  const handleTestFirewall = async () => {
    if (!testInput.trim()) return;

    setTesting(true);
    try {
      // Call analyze endpoint to test firewall
      const response = await fetch('http://localhost:3000/v1/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          text: testInput,
          scanOptions: {
            pii: true,
            secrets: true,
            redact: true,
          },
        }),
      });

      const result = await response.json();
      setTestResult(result);
    } catch (error) {
      console.error('Test failed:', error);
      setTestResult({ error: 'Failed to test firewall. Make sure the server is running.' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <Heading>Loading Dashboard...</Heading>
      </div>
    );
  }

  return (
    <div className={styles.pageContainer}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            {/* Page Header */}
            <div className={styles.pageHeader}>
              <div>
                <Heading>API Command Center</Heading>
                <p className={styles.pageSubtitle}>
                  Real-time monitoring powered by AI • Last updated: just now
                </p>
              </div>
              <div className={styles.headerActions}>
                <Button
                  kind="ghost"
                  size="sm"
                  onClick={refreshData}
                  renderIcon={Renew}
                >
                  Refresh
                </Button>
                <div className={styles.timeRangeButtons}>
                  {timeRanges.map((range) => (
                    <Button
                      key={range.value}
                      kind={selectedTimeRange === range.value ? 'primary' : 'tertiary'}
                      size="sm"
                      onClick={() => setTimeRange(range.value)}
                    >
                      {range.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Metrics */}
            <Grid>
              {/* Metrics Card */}
              <Column lg={16} md={8} sm={4}>
                <Tile style={{ height: '100%' }}>
                  <Stack gap={4}>
                    <Heading>Security Metrics</Heading>
                    <Stack gap={4}>
                      {metricsData.map((metric, index) => {
                        const Icon = metric.icon;
                        return (
                          <div
                            key={index}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '1rem',
                              backgroundColor: darkMode ? '#262626' : '#f4f4f4',
                              borderRadius: '4px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <Icon size={20} style={{ color: metric.color }} />
                              <div>
                                <div style={{ fontSize: '0.875rem', color: '#525252', marginBottom: '0.25rem' }}>
                                  {metric.label}
                                </div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: metric.color }}>
                                  {metric.value}
                                </div>
                              </div>
                            </div>
                            <div style={{
                              fontSize: '0.75rem',
                              color: metric.color,
                              fontWeight: 'bold',
                              textAlign: 'right',
                            }}>
                              {metric.trend}
                            </div>
                          </div>
                        );
                      })}
                    </Stack>
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            {/* Traffic Analytics Graph */}
            <Grid>
              <Column lg={16} md={8} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Traffic Analytics</Heading>
                    <div style={{ height: '300px', width: '100%' }}>
                      <ResponsiveContainer>
                        <LineChart data={timeSeriesData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="time"
                            tickFormatter={(value) => new Date(value).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="allowed"
                            stroke="#24a148"
                            strokeWidth={2}
                            name="Allowed"
                          />
                          <Line
                            type="monotone"
                            dataKey="blocked"
                            stroke="#da1e28"
                            strokeWidth={2}
                            name="Blocked"
                          />
                          <Line
                            type="monotone"
                            dataKey="sanitized"
                            stroke="#ff832b"
                            strokeWidth={2}
                            name="Sanitized"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            {/* Violation Breakdown and Policy Status */}
            <Grid>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Violation Breakdown</Heading>
                    <div style={{ height: '250px', width: '100%' }}>
                      <ResponsiveContainer>
                        <BarChart data={violationBreakdown}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="type" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="count" fill="#0f62fe" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Stack>
                </Tile>
              </Column>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading>Policy Status</Heading>
                    <Stack gap={3}>
                      {(Array.isArray(policies) ? policies : []).map((policy) => (
                        <div
                          key={policy.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.75rem',
                            backgroundColor: darkMode ? '#262626' : '#f4f4f4',
                            borderRadius: '4px',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '0.875rem' }}>{policy.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#525252' }}>
                              {policy.type.toUpperCase()} • {policy.action}
                            </div>
                          </div>
                          <Tag type={policy.enabled ? 'green' : 'gray'}>
                            {policy.enabled ? 'Active' : 'Inactive'}
                          </Tag>
                        </div>
                      ))}
                    </Stack>
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            {/* Recent Activity Table */}
            <Grid>
              <Column lg={12} md={8} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Heading>Recent Activity</Heading>
                      <Button
                        kind="ghost"
                        size="sm"
                        onClick={() => navigate('/requests')}
                        renderIcon={View}
                      >
                        View All
                      </Button>
                    </div>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeader>Time</TableHeader>
                          <TableHeader>Endpoint</TableHeader>
                          <TableHeader>Model</TableHeader>
                          <TableHeader>Tokens</TableHeader>
                          <TableHeader>Redactions</TableHeader>
                          <TableHeader>Violations</TableHeader>
                          <TableHeader>Status</TableHeader>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {recentActivity.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell>
                              {formatDistanceToNow(new Date(request.timestamp), { addSuffix: true })}
                            </TableCell>
                            <TableCell>
                              <code style={{ fontSize: '0.75rem' }}>{request.endpoint}</code>
                            </TableCell>
                            <TableCell>{request.model}</TableCell>
                            <TableCell>{request.tokens === null ? 'N/A' : request.tokens.toLocaleString()}</TableCell>
                            <TableCell>{request.redactions}</TableCell>
                            <TableCell>{request.violations.length}</TableCell>
                            <TableCell>
                              <Tag
                                type={
                                  request.status === 'allowed' ? 'green' :
                                    request.status === 'sanitized' ? 'blue' : 'red'
                                }
                              >
                                {request.status}
                              </Tag>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Stack>
                </Tile>
              </Column>
              <Column lg={4} md={4} sm={4}>
                <Stack gap={4}>
                  {/* Quick Actions */}
                  <Tile>
                    <Stack gap={4}>
                      <Heading style={{ fontSize: '1rem' }}>Quick Actions</Heading>
                      <Stack gap={2}>
                        <Button
                          kind="primary"
                          onClick={() => navigate('/api-keys')}
                          style={{ width: '100%', justifyContent: 'flex-start' }}
                          renderIcon={Key}
                        >
                          Add API Key
                        </Button>
                        <Button
                          kind="secondary"
                          onClick={() => navigate('/routing')}
                          style={{ width: '100%', justifyContent: 'flex-start' }}
                          renderIcon={Settings}
                        >
                          Configure Routing Rule
                        </Button>
                        <Button
                          kind="secondary"
                          onClick={() => navigate('/policies')}
                          style={{ width: '100%', justifyContent: 'flex-start' }}
                          renderIcon={Settings}
                        >
                          Create Policy
                        </Button>
                        <Button
                          kind="tertiary"
                          onClick={() => setShowTestModal(true)}
                          style={{ width: '100%', justifyContent: 'flex-start' }}
                          renderIcon={Security}
                        >
                          Test Firewall
                        </Button>
                        <Button
                          kind="tertiary"
                          onClick={() => navigate('/docs')}
                          style={{ width: '100%', justifyContent: 'flex-start' }}
                          renderIcon={Document}
                        >
                          View Docs
                        </Button>
                      </Stack>
                    </Stack>
                  </Tile>

                  {/* AI Insights Panel */}
                  <Tile>
                    <Stack gap={4}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Heading style={{ fontSize: '1rem' }}>AI Insights</Heading>
                        <Tag type="green">Active</Tag>
                      </div>
                      <Stack gap={3}>
                        {recentInsights.map((insight) => (
                          <div
                            key={insight.id}
                            style={{
                              padding: '0.75rem',
                              backgroundColor: darkMode ? '#262626' : '#f4f4f4',
                              borderRadius: '4px',
                              borderLeft: `3px solid ${insight.severity === 'high' ? '#da1e28' :
                                insight.severity === 'medium' ? '#ff832b' : '#24a148'
                                }`,
                            }}
                          >
                            <div style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                              {insight.title}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#525252', marginBottom: '0.5rem' }}>
                              {insight.description}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#525252' }}>
                              Confidence: {insight.confidence}%
                            </div>
                          </div>
                        ))}
                      </Stack>
                    </Stack>
                  </Tile>
                </Stack>
              </Column>
            </Grid>
          </Stack>
        </Column>
      </Grid>

      {/* Test Firewall Modal */}
      <Modal
        open={showTestModal}
        onRequestClose={() => {
          setShowTestModal(false);
          setTestInput('');
          setTestResult(null);
        }}
        modalHeading="Test Firewall"
        primaryButtonText={testing ? 'Testing...' : 'Test'}
        secondaryButtonText="Cancel"
        onRequestSubmit={handleTestFirewall}
        primaryButtonDisabled={testing || !testInput.trim()}
        size="lg"
      >
        <Form>
          <Stack gap={4}>
            <FormGroup legendText="Test Input">
              <TextArea
                id="test-input"
                labelText="Enter text to test"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Enter text that might contain PII, secrets, or prompt injection..."
                rows={6}
                disabled={testing}
              />
            </FormGroup>
            {testResult && (
              <div style={{
                padding: '1rem',
                backgroundColor: testResult.error ? '#fff1f1' : '#e6f7ed',
                borderRadius: '4px',
                border: `1px solid ${testResult.error ? '#da1e28' : '#24a148'}`,
              }}>
                {testResult.error ? (
                  <div>
                    <strong style={{ color: '#da1e28' }}>Error:</strong> {testResult.error}
                  </div>
                ) : (
                  <div>
                    <div style={{ marginBottom: '0.5rem' }}>
                      <strong>Violations Found:</strong> {testResult.violations?.length || 0}
                    </div>
                    {testResult.redacted && (
                      <div style={{ marginTop: '0.5rem' }}>
                        <strong>Redacted Text:</strong>
                        <div style={{ marginTop: '0.5rem' }}>
                          <CodeSnippet type="multi">
                            {testResult.redacted}
                          </CodeSnippet>
                        </div>
                      </div>
                    )}
                    {testResult.violations && testResult.violations.length > 0 && (
                      <div style={{ marginTop: '0.5rem' }}>
                        <strong>Detected Violations:</strong>
                        <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                          {testResult.violations.map((v: any, i: number) => (
                            <li key={i} style={{ fontSize: '0.875rem' }}>
                              {v.type}: {v.detected}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <p style={{ fontSize: '0.875rem', color: '#525252' }}>
              The firewall will scan this text for violations and show you what would be redacted or blocked.
            </p>
          </Stack>
        </Form>
      </Modal>
    </div>
  );
}

