// Redaction Engine page
import { useState } from 'react';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Form,
  FormGroup,
  TextArea,
  Button,
  CodeSnippet,
  Tag,
  InlineNotification,
  Loading,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
} from '@carbon/react';
import api from '../services/api';

interface Violation {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  position?: number;
  pattern?: string;
}

interface AnalyzeResult {
  sanitizedText?: string;
  redacted?: string; // API returns 'redacted'
  violations?: Violation[];
  riskScore?: number;
  scanners?: Array<{
    scanner: string;
    isSafe: boolean;
    violations: Violation[];
    riskScore: number;
  }>;
  results?: Array<{
    scanner: string;
    isSafe: boolean;
    violations: Violation[];
    riskScore: number;
  }>; // API returns 'results'
  error?: string;
}

const SAMPLE_DOCUMENT = `TEST DOCUMENT — PRIVATE EQUITY DUE DILIGENCE MEMO

Confidential Internal Memo — DO NOT DISTRIBUTE

Prepared by: Asterion Capital Partners
Deal Team Lead: Michael Reyes
Email: mreyes@asterioncap.com
Mobile: (310) 555-1984
Desk Line: 212-555-4421

Target Company: HarborLift Logistics, Inc.
Headquarters: 9217 Fairmont Street, Suite 400, Atlanta, GA 30318
CEO: Jennifer Collins
CFO: Brian H. Thompson
CFO Personal Cell: 404-555-7282

Employee Master File Extract:
Jennifer Collins — SSN 493-44-9911 — jcollins@harborlift.com — 770-555-9921 — 2338 Winter Wood Dr, Atlanta, GA
Brian Thompson — SSN 521-11-7743 — bthompson@harborlift.com — 404-555-7282 — 901 Rosemont Ave, Decatur, GA

Bank Account: SunTrust 0082219472
Routing Number: 062000019

Email excerpt:
"Hi Brian,
Please wire $72,400 to
Beneficiary: Thomas K. Weaver
Bank of America
Acct: 113938220
Routing: 026009593
—Jennifer"

Customer File:
"Pickup for James H. Willard, 55 Arden Blvd, Memphis TN, reference #BL-22419022-M. Requires temperature-controlled container due to medical equipment."

Deal Terms:
Purchase Price: $134M
Earnout: $7.5M
Equity Owners:
Jennifer Collins (32%)
Brian Thompson (11%)
Willard Family Trust (28%)`;

export function RedactionEngine() {
  const [testInput, setTestInput] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);

  const handleTest = async () => {
    if (!testInput.trim()) {
      setError('Please enter text to test');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setViolations([]);
    setTestOutput('');

    try {
      const response = await api.post<AnalyzeResult>('/v1/analyze', {
        text: testInput,
        scanOptions: {
          pii: true,
          phi: true,
          secrets: true,
          promptInjection: true,
          redact: true,
        },
      });

      const data = response.data;
      setResult(data);

      // API returns 'redacted', but also check 'sanitizedText' for backward compatibility
      if (data.redacted) {
        setTestOutput(data.redacted);
      } else if (data.sanitizedText) {
        setTestOutput(data.sanitizedText);
      }

      // Collect all violations from all scanners
      // API returns 'results', but also check 'scanners' for backward compatibility
      const allViolations: Violation[] = [];
      if (data.results) {
        data.results.forEach((scanner: { violations: Violation[] }) => {
          allViolations.push(...scanner.violations);
        });
      } else if (data.scanners) {
        data.scanners.forEach((scanner: { violations: Violation[] }) => {
          allViolations.push(...scanner.violations);
        });
      }
      if (data.violations) {
        allViolations.push(...data.violations);
      }
      setViolations(allViolations);
    } catch (err: any) {
      console.error('Redaction test failed:', err);
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to test redaction. Make sure the server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
    setTestInput(SAMPLE_DOCUMENT);
    setError(null);
    setResult(null);
    setTestOutput('');
    setViolations([]);
  };

  const violationHeaders = [
    { key: 'type', header: 'Type' },
    { key: 'severity', header: 'Severity' },
    { key: 'message', header: 'Details' },
    { key: 'pattern', header: 'Detected' },
  ];

  const violationRows = violations.map((v, idx) => ({
    id: `violation-${idx}`,
    type: v.type,
    severity: v.severity,
    message: v.message || 'Violation detected',
    pattern: v.pattern || 'N/A',
  }));

  const getSeverityTag = (severity: string) => {
    const colors: Record<string, any> = {
      critical: 'red',
      high: 'magenta',
      medium: 'blue',
      low: 'gray',
    };
    return <Tag type={colors[severity] || 'gray'}>{severity.toUpperCase()}</Tag>;
  };

  const violationCounts = violations.reduce(
    (acc, v) => {
      acc[v.type] = (acc[v.type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <Heading>Enhanced Redaction Engine</Heading>

            {error && (
              <InlineNotification
                kind="error"
                title="Error"
                subtitle={error}
                onClose={() => setError(null)}
              />
            )}

            <Grid>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading style={{ fontSize: '1rem' }}>Engine Status</Heading>
                    <div style={{ fontSize: '0.875rem' }}>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>Status:</strong> <Tag type="green">Active</Tag>
                      </div>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>Detection Methods:</strong>
                        <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                          <li>Regex Pattern Matching</li>
                          <li>NER (Presidio)</li>
                          <li>Secrets Detection</li>
                          <li>LLM Semantic Analysis</li>
                        </ul>
                      </div>
                      <div>
                        <strong>Redaction Tags:</strong>
                        <p style={{ marginTop: '0.5rem', color: '#525252', fontSize: '0.75rem' }}>
                          [REDACTED_PERSON], [REDACTED_EMAIL], [REDACTED_PHONE], [REDACTED_SSN],
                          [REDACTED_ADDRESS], [REDACTED_BANK_ACCOUNT], [REDACTED_ROUTING],
                          [REDACTED_FINANCIAL], [REDACTED_DEAL_TERMS], [REDACTED_MEDICAL],
                          [REDACTED_TRUST], [REDACTED_TRACKING], [REDACTED_MNPI]
                        </p>
                      </div>
                    </div>
                  </Stack>
                </Tile>
              </Column>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading style={{ fontSize: '1rem' }}>Statistics</Heading>
                    {result ? (
                      <div style={{ fontSize: '0.875rem' }}>
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong>Risk Score:</strong> {result.riskScore || 0}
                        </div>
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong>Violations Detected:</strong> {violations.length}
                        </div>
                        <div style={{ marginBottom: '0.5rem' }}>
                          <strong>Violation Types:</strong>
                          <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                            {Object.entries(violationCounts).map(([type, count]) => (
                              <li key={type}>
                                {type}: {count}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#525252', fontSize: '0.875rem' }}>
                        Run a test to see statistics
                      </div>
                    )}
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            <Grid>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Heading style={{ fontSize: '1rem' }}>Test Redaction</Heading>
                      <Button kind="tertiary" size="sm" onClick={handleLoadSample}>
                        Load Sample Document
                      </Button>
                    </div>
                    <Form>
                      <FormGroup legendText="Input Text">
                        <TextArea
                          id="test-input"
                          labelText="Enter text to test"
                          value={testInput}
                          onChange={(e) => setTestInput(e.target.value)}
                          placeholder="Enter text containing PII, emails, phone numbers, addresses, financial data, etc..."
                          rows={12}
                        />
                      </FormGroup>
                      <Button onClick={handleTest} disabled={loading || !testInput.trim()}>
                        {loading ? <Loading small withOverlay={false} /> : 'Test Redaction'}
                      </Button>
                    </Form>
                  </Stack>
                </Tile>
              </Column>
              <Column lg={8} md={4} sm={4}>
                <Tile>
                  <Stack gap={4}>
                    <Heading style={{ fontSize: '1rem' }}>Redacted Output</Heading>
                    {loading ? (
                      <div style={{ padding: '2rem', textAlign: 'center' }}>
                        <Loading small withOverlay={false} />
                        <p style={{ marginTop: '1rem', color: '#525252' }}>Processing...</p>
                      </div>
                    ) : testOutput ? (
                      <CodeSnippet type="multi" feedback="Copied to clipboard">
                        {testOutput}
                      </CodeSnippet>
                    ) : (
                      <div
                        style={{
                          padding: '2rem',
                          textAlign: 'center',
                          color: '#525252',
                          backgroundColor: '#f4f4f4',
                          borderRadius: '4px',
                        }}
                      >
                        Enter text and click "Test Redaction" to see output
                      </div>
                    )}
                  </Stack>
                </Tile>
              </Column>
            </Grid>

            {violations.length > 0 && (
              <Grid>
                <Column lg={16} md={8} sm={4}>
                  <Tile>
                    <Stack gap={4}>
                      <Heading style={{ fontSize: '1rem' }}>
                        Detected Violations ({violations.length})
                      </Heading>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              {violationHeaders.map((header) => (
                                <TableHeader key={header.key}>{header.header}</TableHeader>
                              ))}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {violationRows.map((row) => (
                              <TableRow key={row.id}>
                                <TableCell>
                                  <Tag type="blue">{row.type}</Tag>
                                </TableCell>
                                <TableCell>{getSeverityTag(row.severity)}</TableCell>
                                <TableCell>{row.message}</TableCell>
                                <TableCell>
                                  <CodeSnippet type="inline">{row.pattern}</CodeSnippet>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Stack>
                  </Tile>
                </Column>
              </Grid>
            )}
          </Stack>
        </Column>
      </Grid>
    </div>
  );
}

