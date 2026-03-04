// Enhanced Documentation page with tabs
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Accordion,
  AccordionItem,
  CodeSnippet,
  Link as CarbonLink,
  Tabs,
  Tab,
  TabList,
  TabPanels,
  TabPanel,
} from '@carbon/react';

export function Docs() {
  const navigate = useNavigate();
  
  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <Heading>Documentation</Heading>

            <Tabs>
              <TabList aria-label="Documentation tabs">
                <Tab>Quickstart</Tab>
                <Tab>SDK Examples</Tab>
                <Tab>API Reference</Tab>
                <Tab>Integration Guide</Tab>
              </TabList>
              <TabPanels>
                {/* Quickstart Tab */}
                <TabPanel>
                  <Stack gap={6}>
                    <Tile>
                      <Stack gap={6}>
                        <Heading>Quick Start</Heading>
                        <p>
                          SentinelLayer is an AI data-security middleware that protects your LLM applications
                          from data leaks, PII exposure, and security threats.
                        </p>

                        <Heading style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>1. Get Your API Key</Heading>
                        <p>
                          Go to the{' '}
                          <CarbonLink 
                            href="#" 
                            onClick={(e) => {
                              e.preventDefault();
                              navigate('/api-keys');
                            }}
                          >
                            API Keys page
                          </CarbonLink>
                          {' '}and create a new key. Save it securely!
                        </p>

                        <Heading style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>2. Make Your First Request</Heading>
                        <CodeSnippet type="multi">
                          {`curl -X POST http://localhost:3000/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [{"role": "user", "content": "Hello"}],
    "model": "gpt-3.5-turbo"
  }'`}
                        </CodeSnippet>

                        <Heading style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>3. Test the Firewall</Heading>
                        <p>
                          Try sending a request with PII or sensitive data. The firewall will automatically
                          detect and redact it before sending to the LLM.
                        </p>
                        <CodeSnippet type="multi">
                          {`curl -X POST http://localhost:3000/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [{"role": "user", "content": "My email is john@example.com"}],
    "model": "gpt-3.5-turbo"
  }'`}
                        </CodeSnippet>
                      </Stack>
                    </Tile>
                  </Stack>
                </TabPanel>

                {/* SDK Examples Tab */}
                <TabPanel>
                  <Stack gap={6}>
                    <Tile>
                      <Stack gap={6}>
                        <Heading>SDK Examples</Heading>
                        <Accordion>
                          <AccordionItem title="Python - OpenAI SDK">
                            <CodeSnippet type="multi">
                              {`from openai import OpenAI

client = OpenAI(
    api_key="YOUR_SENTINEL_API_KEY",
    base_url="http://localhost:3000/v1/proxy"
)

response = client.chat.completions.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Hello"}]
)
print(response.choices[0].message.content)`}
                            </CodeSnippet>
                          </AccordionItem>

                          <AccordionItem title="Node.js - OpenAI SDK">
                            <CodeSnippet type="multi">
                              {`import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: 'YOUR_SENTINEL_API_KEY',
  baseURL: 'http://localhost:3000/v1/proxy',
});

const completion = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello' }],
});

console.log(completion.choices[0].message.content);`}
                            </CodeSnippet>
                          </AccordionItem>

                          <AccordionItem title="LangChain">
                            <CodeSnippet type="multi">
                              {`from langchain.chat_models import ChatOpenAI

llm = ChatOpenAI(
    openai_api_base="http://localhost:3000/v1/proxy",
    openai_api_key="YOUR_SENTINEL_API_KEY"
)

response = llm.invoke("Hello, how are you?")
print(response.content)`}
                            </CodeSnippet>
                          </AccordionItem>
                        </Accordion>
                      </Stack>
                    </Tile>
                  </Stack>
                </TabPanel>

                {/* API Reference Tab */}
                <TabPanel>
                  <Stack gap={6}>
                    <Tile>
                      <Stack gap={6}>
                        <Heading>API Reference</Heading>
                        <Accordion>
                          <AccordionItem title="POST /v1/chat/completions">
                            <Stack gap={4}>
                              <p>Chat completions with security scanning and redaction.</p>
                              <CodeSnippet type="multi">
                                {`POST /v1/chat/completions
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "messages": [
    {"role": "user", "content": "Your message here"}
  ],
  "model": "gpt-3.5-turbo",
  "temperature": 0.7
}`}
                              </CodeSnippet>
                            </Stack>
                          </AccordionItem>

                          <AccordionItem title="POST /v1/proxy/chat/completions">
                            <Stack gap={4}>
                              <p>OpenAI-compatible proxy endpoint. Use this for drop-in replacement.</p>
                              <CodeSnippet type="multi">
                                {`POST /v1/proxy/chat/completions
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "model": "gpt-4",
  "messages": [{"role": "user", "content": "Hello"}]
}`}
                              </CodeSnippet>
                            </Stack>
                          </AccordionItem>

                          <AccordionItem title="POST /v1/analyze">
                            <Stack gap={4}>
                              <p>Analyze text for PII, secrets, and threats.</p>
                              <CodeSnippet type="multi">
                                {`POST /v1/analyze
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "text": "My email is john@example.com",
  "scanOptions": {
    "pii": true,
    "secrets": true,
    "redact": true
  }
}`}
                              </CodeSnippet>
                            </Stack>
                          </AccordionItem>

                          <AccordionItem title="GET /v1/logs">
                            <Stack gap={4}>
                              <p>View audit logs for your requests.</p>
                              <CodeSnippet type="multi">
                                {`GET /v1/logs?limit=10&offset=0
Authorization: Bearer YOUR_API_KEY`}
                              </CodeSnippet>
                            </Stack>
                          </AccordionItem>
                        </Accordion>
                      </Stack>
                    </Tile>
                  </Stack>
                </TabPanel>

                {/* Integration Guide Tab */}
                <TabPanel>
                  <Stack gap={6}>
                    <Tile>
                      <Stack gap={6}>
                        <Heading>How to Integrate the Firewall</Heading>
                        <div>
                          <Heading style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Step 1: Get Your API Key</Heading>
                          <p>Create an API key from the API Keys page in your dashboard.</p>
                        </div>
                        <div>
                          <Heading style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Step 2: Update Your Base URL</Heading>
                          <p>Change your OpenAI/Anthropic base URL to point to SentinelLayer:</p>
                          <CodeSnippet type="inline">http://localhost:3000/v1/proxy</CodeSnippet>
                        </div>
                        <div>
                          <Heading style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Step 3: Use Your SentinelLayer API Key</Heading>
                          <p>Replace your provider API key with your SentinelLayer API key.</p>
                        </div>
                        <div>
                          <Heading style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Step 4: Configure Policies</Heading>
                          <p>Set up security policies in the Policies page to customize what gets blocked or sanitized.</p>
                        </div>
                        <div>
                          <Heading style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Step 5: Monitor & Test</Heading>
                          <p>Use the Dashboard and Requests pages to monitor activity and test your integration.</p>
                        </div>
                      </Stack>
                    </Tile>

                    <Tile>
                      <Stack gap={6}>
                        <Heading>Security Features</Heading>
                        <ul>
                          <li>
                            <strong>PII Detection:</strong> Automatically detects and redacts personally
                            identifiable information
                          </li>
                          <li>
                            <strong>Secret Detection:</strong> Finds API keys, tokens, and credentials
                          </li>
                          <li>
                            <strong>Prompt Injection Protection:</strong> Blocks malicious prompt injection
                            attempts
                          </li>
                          <li>
                            <strong>Content Moderation:</strong> Scans for toxic or harmful content
                          </li>
                          <li>
                            <strong>Audit Logging:</strong> Complete audit trail of all requests
                          </li>
                        </ul>
                      </Stack>
                    </Tile>
                  </Stack>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </Stack>
        </Column>
      </Grid>
    </div>
  );
}
