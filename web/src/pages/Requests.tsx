// Requests page with searchable DataTable
import { useState, useMemo, useEffect } from 'react';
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
  Modal,
  Button,
  Dropdown,
  TextInput,
} from '@carbon/react';
import { View } from '@carbon/icons-react';
import { useStore } from '../store/useStore';
import { format } from 'date-fns';
import type { Request } from '../types';

export function Requests() {
  const { requests, fetchRequests } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [violationFilter, setViolationFilter] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchRequests({ limit: 200 });
  }, [fetchRequests]);

  // Filter requests
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      const matchesSearch = 
        req.endpoint.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.sourceIp.includes(searchTerm);
      
      const matchesModel = modelFilter === 'all' || req.model === modelFilter;
      const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
      const matchesViolation = 
        violationFilter === 'all' ||
        (violationFilter === 'none' && req.violations.length === 0) ||
        req.violations.some((v) => v.type === violationFilter);

      return matchesSearch && matchesModel && matchesStatus && matchesViolation;
    });
  }, [requests, searchTerm, modelFilter, statusFilter, violationFilter]);

  const headers = [
    { key: 'timestamp', header: 'Time' },
    { key: 'endpoint', header: 'Endpoint' },
    { key: 'model', header: 'Model' },
    { key: 'tokens', header: 'Tokens' },
    { key: 'violations', header: 'Violations' },
    { key: 'redactions', header: 'Redactions' },
    { key: 'status', header: 'Status' },
    { key: 'sourceIp', header: 'Source IP' },
  ];

  // Removed unused rows variable

  const handleRowClick = (row: any) => {
    const request = requests.find((r) => r.id === row.id);
    if (request) {
      setSelectedRequest(request);
      setShowDetailModal(true);
    }
  };

  const models = Array.from(new Set(requests.map((r) => r.model))).sort();

  // Prepare dropdown items
  const modelItems = [
    { id: 'all', label: 'All Models' },
    ...models.map((model) => ({ id: model, label: model })),
  ];

  const statusItems = [
    { id: 'all', label: 'All Status' },
    { id: 'allowed', label: 'Allowed' },
    { id: 'safe', label: 'Safe' },
    { id: 'sanitized', label: 'Sanitized' },
    { id: 'violations_detected', label: 'Violations Detected' },
    { id: 'blocked', label: 'Blocked' },
  ];

  const violationItems = [
    { id: 'all', label: 'All' },
    { id: 'none', label: 'No Violations' },
    { id: 'pii', label: 'PII' },
    { id: 'phi', label: 'PHI' },
    { id: 'prompt_injection', label: 'Prompt Injection' },
    { id: 'secrets', label: 'Secrets' },
    { id: 'toxicity', label: 'Toxicity' },
  ];

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <Heading>Requests</Heading>

            {/* Filters */}
            <Tile>
              <Stack gap={4}>
                <Heading style={{ fontSize: '1rem' }}>Filters</Heading>
                <Grid>
                  <Column lg={4} md={4} sm={4} style={{ marginBottom: '1.5rem' }}>
                    <Dropdown
                      id="model-filter"
                      titleText="Model"
                      helperText="Filter requests by AI model"
                      label="Choose an option"
                      items={modelItems}
                      selectedItem={modelItems.find((item) => item.id === modelFilter) || modelItems[0]}
                      onChange={({ selectedItem }) => {
                        if (selectedItem) {
                          setModelFilter(selectedItem.id);
                        }
                      }}
                      size="md"
                    />
                  </Column>
                  <Column lg={4} md={4} sm={4} style={{ marginBottom: '1.5rem' }}>
                    <Dropdown
                      id="status-filter"
                      titleText="Status"
                      helperText="Filter by request status"
                      label="Choose an option"
                      items={statusItems}
                      selectedItem={statusItems.find((item) => item.id === statusFilter) || statusItems[0]}
                      onChange={({ selectedItem }) => {
                        if (selectedItem) {
                          setStatusFilter(selectedItem.id);
                        }
                      }}
                      size="md"
                    />
                  </Column>
                  <Column lg={4} md={4} sm={4} style={{ marginBottom: '1.5rem' }}>
                    <Dropdown
                      id="violation-filter"
                      titleText="Violation Type"
                      helperText="Filter by detected violation type"
                      label="Choose an option"
                      items={violationItems}
                      selectedItem={violationItems.find((item) => item.id === violationFilter) || violationItems[0]}
                      onChange={({ selectedItem }) => {
                        if (selectedItem) {
                          setViolationFilter(selectedItem.id);
                        }
                      }}
                      size="md"
                    />
                  </Column>
                  <Column lg={4} md={4} sm={4} style={{ marginBottom: '1.5rem' }}>
                    <TextInput
                      id="ip-filter"
                      labelText="Source IP"
                      helperText="Filter by source IP address"
                      placeholder="e.g., 192.168.1.1"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </Column>
                </Grid>
              </Stack>
            </Tile>

            {/* DataTable */}
            <Tile>
              <Table>
                <TableHead>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHeader key={header.key}>{header.header}</TableHeader>
                    ))}
                    <TableHeader>Actions</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredRequests.map((request) => (
                    <TableRow 
                      key={request.id}
                      onClick={() => handleRowClick({ id: request.id })}
                      style={{ cursor: 'pointer' }}
                    >
                      <TableCell>
                        {request.timestamp ? format(new Date(request.timestamp), 'MMM d, HH:mm:ss') : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <code style={{ fontSize: '0.75rem' }}>{request.endpoint}</code>
                      </TableCell>
                      <TableCell>
                        {request.endpoint === '/v1/analyze' && request.model === 'analysis' 
                          ? 'analysis' 
                          : request.model}
                      </TableCell>
                      <TableCell>
                        {request.tokens === null ? 'N/A' : request.tokens.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {request.violations.length > 0 ? (
                          <Tag type="red" size="sm">{request.violations.length}</Tag>
                        ) : (
                          <Tag type="green" size="sm">0</Tag>
                        )}
                      </TableCell>
                      <TableCell>{request.redactions}</TableCell>
                      <TableCell>
                        <Tag 
                          type={
                            request.status === 'allowed' || request.status === 'safe' ? 'green' :
                            request.status === 'sanitized' ? 'blue' :
                            request.status === 'violations_detected' ? 'orange' : 'red'
                          }
                          size="sm"
                        >
                          {request.status === 'violations_detected' ? 'violations' :
                           request.status === 'safe' ? 'safe' : request.status}
                        </Tag>
                      </TableCell>
                      <TableCell>
                        <code style={{ fontSize: '0.75rem' }}>{request.sourceIp}</code>
                      </TableCell>
                      <TableCell>
                        <Button
                          kind="ghost"
                          size="sm"
                          hasIconOnly
                          iconDescription="View Details"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRequest(request);
                            setShowDetailModal(true);
                          }}
                          renderIcon={View}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredRequests.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#525252' }}>
                  No requests found matching your filters
                </div>
              )}
            </Tile>
          </Stack>
        </Column>
      </Grid>

      {/* Request Detail Modal */}
      <Modal
        open={showDetailModal}
        onRequestClose={() => {
          setShowDetailModal(false);
          setSelectedRequest(null);
        }}
        modalHeading="Request Details"
        primaryButtonText="Close"
        onRequestSubmit={() => {
          setShowDetailModal(false);
          setSelectedRequest(null);
        }}
        size="lg"
      >
        {selectedRequest && (
          <Stack gap={6}>
            <div>
              <Heading style={{ fontSize: '1rem', marginBottom: '1rem' }}>Request Information</Heading>
              <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.75rem 1rem', fontSize: '0.875rem' }}>
                <div style={{ color: '#525252' }}>Time:</div>
                <div>{selectedRequest.timestamp ? format(new Date(selectedRequest.timestamp), 'PPpp') : 'N/A'}</div>
                <div style={{ color: '#525252' }}>Endpoint:</div>
                <div><code>{selectedRequest.endpoint}</code></div>
                <div style={{ color: '#525252' }}>Model:</div>
                <div>{selectedRequest.model}</div>
                <div style={{ color: '#525252' }}>Tokens:</div>
                <div>{selectedRequest.tokens === null ? 'N/A' : selectedRequest.tokens.toLocaleString()}</div>
                <div style={{ color: '#525252' }}>Status:</div>
                <div>
                  <Tag 
                    type={
                      selectedRequest.status === 'allowed' || selectedRequest.status === 'safe' ? 'green' :
                      selectedRequest.status === 'sanitized' ? 'blue' :
                      selectedRequest.status === 'violations_detected' ? 'orange' : 'red'
                    }
                  >
                    {selectedRequest.status === 'violations_detected' ? 'violations detected' :
                     selectedRequest.status === 'safe' ? 'safe' : selectedRequest.status}
                  </Tag>
                </div>
                <div style={{ color: '#525252' }}>Source IP:</div>
                <div><code>{selectedRequest.sourceIp}</code></div>
              </div>
            </div>

            {selectedRequest.violations.length > 0 && (
              <div>
                <Heading style={{ fontSize: '1rem', marginBottom: '1rem' }}>Violations Detected</Heading>
                <Stack gap={2}>
                  {selectedRequest.violations.map((violation, index) => (
                    <div
                      key={index}
                      style={{
                        padding: '1rem',
                        backgroundColor: '#f4f4f4',
                        borderRadius: '4px',
                        borderLeft: `3px solid ${
                          violation.severity === 'critical' ? '#da1e28' :
                          violation.severity === 'high' ? '#ff832b' :
                          violation.severity === 'medium' ? '#f1c21b' : '#24a148'
                        }`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <Tag type="red" size="sm">{violation.type.toUpperCase()}</Tag>
                        <Tag 
                          type={
                            violation.severity === 'critical' || violation.severity === 'high' ? 'red' :
                            violation.severity === 'medium' ? 'blue' : 'green'
                          }
                          size="sm"
                        >
                          {violation.severity}
                        </Tag>
                      </div>
                      <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                        <strong>Detected:</strong> {violation.detected}
                      </div>
                      {violation.redacted && (
                        <div style={{ fontSize: '0.875rem', color: '#525252' }}>
                          <strong>Redacted:</strong> {violation.redacted}
                        </div>
                      )}
                      <div style={{ fontSize: '0.75rem', color: '#525252', marginTop: '0.5rem' }}>
                        Confidence: {violation.confidence}%
                      </div>
                    </div>
                  ))}
                </Stack>
              </div>
            )}

            {selectedRequest.requestBody && (
              <div>
                <Heading style={{ fontSize: '1rem', marginBottom: '1rem' }}>Request Body</Heading>
                <pre style={{ 
                  padding: '1rem', 
                  backgroundColor: '#f4f4f4', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  fontSize: '0.75rem',
                }}>
                  {JSON.stringify(JSON.parse(selectedRequest.requestBody), null, 2)}
                </pre>
              </div>
            )}
          </Stack>
        )}
      </Modal>
    </div>
  );
}

