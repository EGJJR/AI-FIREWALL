// Logs page
import { useState, useMemo } from 'react';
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
  Dropdown,
  Button,
  TextInput,
} from '@carbon/react';
import { Download } from '@carbon/icons-react';
import { useStore } from '../store/useStore';
import { format } from 'date-fns';

export function Logs() {
  const logs = useStore((state) => state.logs);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
      const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;
      const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesLevel && matchesCategory && matchesSearch;
    });
  }, [logs, levelFilter, categoryFilter, searchTerm]);

  const handleExport = () => {
    const csv = [
      ['Timestamp', 'Level', 'Category', 'Message'].join(','),
      ...filteredLogs.map((log) =>
        [
          new Date(log.timestamp).toISOString(),
          log.level,
          log.category,
          `"${log.message.replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${new Date().toISOString()}.csv`;
    a.click();
  };

  // Prepare dropdown items
  const levelItems = [
    { id: 'all', label: 'All Levels' },
    { id: 'info', label: 'Info' },
    { id: 'warn', label: 'Warning' },
    { id: 'error', label: 'Error' },
    { id: 'debug', label: 'Debug' },
  ];

  const categoryItems = [
    { id: 'all', label: 'All Categories' },
    { id: 'system', label: 'System' },
    { id: 'security', label: 'Security' },
    { id: 'api', label: 'API' },
  ];

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Heading>System Logs</Heading>
              <Button
                onClick={handleExport}
                renderIcon={Download}
              >
                Export Logs
              </Button>
            </div>

            {/* Filters */}
            <Tile>
              <Stack gap={4}>
                <Heading style={{ fontSize: '1rem' }}>Filters</Heading>
                <Grid>
                  <Column lg={4} md={4} sm={4}>
                    <Dropdown
                      id="level-filter"
                      titleText="Severity"
                      helperText="Filter logs by severity level"
                      label="Choose an option"
                      items={levelItems}
                      selectedItem={levelItems.find((item) => item.id === levelFilter) || levelItems[0]}
                      onChange={({ selectedItem }) => {
                        if (selectedItem) {
                          setLevelFilter(selectedItem.id);
                        }
                      }}
                      size="md"
                    />
                  </Column>
                  <Column lg={4} md={4} sm={4}>
                    <Dropdown
                      id="category-filter"
                      titleText="Category"
                      helperText="Filter logs by category"
                      label="Choose an option"
                      items={categoryItems}
                      selectedItem={categoryItems.find((item) => item.id === categoryFilter) || categoryItems[0]}
                      onChange={({ selectedItem }) => {
                        if (selectedItem) {
                          setCategoryFilter(selectedItem.id);
                        }
                      }}
                      size="md"
                    />
                  </Column>
                  <Column lg={8} md={4} sm={4}>
                    <TextInput
                      id="search"
                      labelText="Search"
                      placeholder="Search log messages..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </Column>
                </Grid>
              </Stack>
            </Tile>

            {/* Logs Table */}
            <Tile>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeader>Timestamp</TableHeader>
                    <TableHeader>Level</TableHeader>
                    <TableHeader>Category</TableHeader>
                    <TableHeader>Message</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        {format(new Date(log.timestamp), 'PPpp')}
                      </TableCell>
                      <TableCell>
                        <Tag
                          type={
                            log.level === 'error' ? 'red' :
                            log.level === 'warn' ? 'blue' :
                            log.level === 'info' ? 'green' : 'gray'
                          }
                          size="sm"
                        >
                          {log.level.toUpperCase()}
                        </Tag>
                      </TableCell>
                      <TableCell>
                        <Tag type="gray" size="sm">{log.category}</Tag>
                      </TableCell>
                      <TableCell>
                        <div style={{ fontSize: '0.875rem' }}>{log.message}</div>
                        {log.metadata && (
                          <div style={{ fontSize: '0.75rem', color: '#525252', marginTop: '0.25rem' }}>
                            {JSON.stringify(log.metadata)}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredLogs.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#525252' }}>
                  No logs found matching your filters
                </div>
              )}
            </Tile>
          </Stack>
        </Column>
      </Grid>
    </div>
  );
}

