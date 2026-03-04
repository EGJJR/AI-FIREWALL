import { useEffect, useState } from 'react';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Select,
  SelectItem,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  InlineLoading,
  InlineNotification,
  Button,
} from '@carbon/react';
import { userService } from '../services/user';
import type { UsageRecord } from '../services/user';
import { format } from 'date-fns';

export function Usage() {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState({
    totalTokens: 0,
    totalCost: 0,
    requestCount: 0,
  });
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    console.log('[Usage] Component mounted, loading usage data...');
    loadUsage();
  }, [days]);

  const loadUsage = async () => {
    setLoading(true);
    setError('');
    try {
      console.log('[Usage] Fetching usage data for', days, 'days...');
      const data = await userService.getUsage(days);
      console.log('[Usage] Usage data loaded:', data);
      setSummary(data.summary || { totalTokens: 0, totalCost: 0, requestCount: 0 });
      setRecords(data.records || []);
    } catch (err: any) {
      console.error('[Usage] Failed to load usage:', err);
      const errorMessage = err?.response?.data?.error?.message 
        || err?.message 
        || err?.userMessage
        || 'Failed to load usage data. Please try refreshing the page.';
      setError(errorMessage);
      setSummary({ totalTokens: 0, totalCost: 0, requestCount: 0 });
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const headers = [
    { key: 'timestamp', header: 'Time' },
    { key: 'endpoint', header: 'Endpoint' },
    { key: 'tokensUsed', header: 'Tokens' },
    { key: 'costUsd', header: 'Cost' },
  ];

  const rows = records.map((usageRecord) => {
    let timestampText = 'Unknown';
    try {
      // Handle both number and date string timestamps
      const timestamp = typeof usageRecord.timestamp === 'number' 
        ? usageRecord.timestamp 
        : new Date(usageRecord.timestamp).getTime();
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
        timestampText = format(date, 'MMM d, yyyy HH:mm');
      }
    } catch (e) {
      console.error('[Usage] Error formatting timestamp:', e);
    }

    return {
      id: usageRecord.id,
      timestamp: timestampText,
      endpoint: usageRecord.endpoint || 'Unknown',
      tokensUsed: (usageRecord.tokensUsed || 0).toLocaleString(),
      costUsd: `$${(usageRecord.costUsd || 0).toFixed(4)}`,
    };
  });

  if (loading) {
    return (
      <Grid fullWidth style={{ padding: '2rem' }}>
        <Column lg={16} md={8} sm={4}>
          <InlineLoading description="Loading usage data..." />
        </Column>
      </Grid>
    );
  }

  return (
    <Grid fullWidth style={{ padding: '2rem' }}>
      <Column lg={16} md={8} sm={4}>
        <Stack gap={6}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <Heading>Usage Analytics</Heading>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <Select
                      id="time-range"
                      labelText="Time Range"
                      helperText="Select the time period for usage data"
                      value={days.toString()}
                      onChange={(e) => setDays(parseInt(e.target.value))}
                      size="md"
                      style={{ width: '200px' }}
                    >
                      <SelectItem value="7" text="Last 7 days" />
                      <SelectItem value="30" text="Last 30 days" />
                      <SelectItem value="90" text="Last 90 days" />
                    </Select>
              <Button
                kind="ghost"
                size="sm"
                onClick={loadUsage}
                disabled={loading}
              >
                Refresh
              </Button>
            </div>
          </div>

          {error && (
            <InlineNotification
              kind="error"
              title="Error Loading Usage Data"
              subtitle={error}
              onClose={() => setError('')}
              lowContrast
            />
          )}

          <Grid>
            <Column lg={4} md={4} sm={4}>
              <Tile>
                <Stack gap={3}>
                  <div style={{ fontSize: '0.875rem', color: '#525252' }}>Total Requests</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    {(summary.requestCount || 0).toLocaleString()}
                  </div>
                </Stack>
              </Tile>
            </Column>
            <Column lg={4} md={4} sm={4}>
              <Tile>
                <Stack gap={3}>
                  <div style={{ fontSize: '0.875rem', color: '#525252' }}>Total Tokens</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    {(summary.totalTokens || 0).toLocaleString()}
                  </div>
                </Stack>
              </Tile>
            </Column>
            <Column lg={4} md={4} sm={4}>
              <Tile>
                <Stack gap={3}>
                  <div style={{ fontSize: '0.875rem', color: '#525252' }}>Total Cost</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    ${(summary.totalCost || 0).toFixed(2)}
                  </div>
                </Stack>
              </Tile>
            </Column>
            <Column lg={4} md={4} sm={4}>
              <Tile>
                <Stack gap={3}>
                  <div style={{ fontSize: '0.875rem', color: '#525252' }}>Avg Cost per Request</div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    {(summary.requestCount || 0) > 0
                      ? `$${((summary.totalCost || 0) / (summary.requestCount || 1)).toFixed(4)}`
                      : '$0.0000'}
                  </div>
                </Stack>
              </Tile>
            </Column>
          </Grid>

          <Tile>
            <Stack gap={4}>
              <Heading>Usage History</Heading>
              {rows.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#525252' }}>
                  <div style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>No Usage Data</div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {error 
                      ? 'Unable to load usage data. Please try refreshing.'
                      : 'No usage data found for the selected time period. Make some API requests to see usage analytics here.'}
                  </div>
                </div>
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      {headers.map((header) => (
                        <TableHeader key={header.key}>{header.header}</TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.timestamp}</TableCell>
                        <TableCell>{row.endpoint}</TableCell>
                        <TableCell>{row.tokensUsed}</TableCell>
                        <TableCell>{row.costUsd}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Stack>
          </Tile>
        </Stack>
      </Column>
    </Grid>
  );
}

