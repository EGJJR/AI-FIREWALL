// Settings page
import { useState } from 'react';
import {
  Grid,
  Column,
  Heading,
  Stack,
  Form,
  FormGroup,
  TextInput,
  Toggle,
  Button,
  Accordion,
  AccordionItem,
  Tag,
} from '@carbon/react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../store/useStore';

export function Settings() {
  const { company } = useAuth();
  const { darkMode, setDarkMode } = useStore();
  const [notifications, setNotifications] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <Heading>Settings</Heading>

            <Accordion>
              {/* Company Info */}
              <AccordionItem title="Company Information">
                <Form>
                  <Stack gap={4}>
                    <TextInput
                      id="company-name"
                      labelText="Company Name"
                      value={company?.name || ''}
                      readOnly
                    />
                    <TextInput
                      id="company-email"
                      labelText="Email"
                      value={company?.email || ''}
                      readOnly
                    />
                    <div>
                      <strong>Tier:</strong>{' '}
                      <Tag type={company?.tier === 'paid' ? 'blue' : 'gray'}>
                        {company?.tier || 'free'}
                      </Tag>
                    </div>
                  </Stack>
                </Form>
              </AccordionItem>

              {/* Billing */}
              <AccordionItem title="Billing">
                <div style={{ padding: '1rem', textAlign: 'center', color: '#525252' }}>
                  <p>Billing management coming soon</p>
                  <p style={{ fontSize: '0.875rem' }}>Contact support for billing inquiries</p>
                </div>
              </AccordionItem>

              {/* Integrations */}
              <AccordionItem title="Integrations">
                <Stack gap={4}>
                  <div style={{ padding: '1rem', backgroundColor: '#f4f4f4', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>OpenAI</div>
                    <Tag type="green" size="sm">Connected</Tag>
                  </div>
                  <div style={{ padding: '1rem', backgroundColor: '#f4f4f4', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Anthropic</div>
                    <Tag type="green" size="sm">Connected</Tag>
                  </div>
                  <div style={{ padding: '1rem', backgroundColor: '#f4f4f4', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Local Llama</div>
                    <Tag type="gray" size="sm">Not Configured</Tag>
                  </div>
                </Stack>
              </AccordionItem>

              {/* Team Members */}
              <AccordionItem title="Team Members">
                <div style={{ padding: '1rem', textAlign: 'center', color: '#525252' }}>
                  <p>Team management coming soon</p>
                </div>
              </AccordionItem>

              {/* Account Settings */}
              <AccordionItem title="Account Settings">
                <Form>
                  <Stack gap={4}>
                    <FormGroup legendText="Preferences">
                      <Toggle
                        id="dark-mode"
                        labelText="Dark Mode"
                        toggled={darkMode}
                        onToggle={setDarkMode}
                      />
                      <Toggle
                        id="notifications"
                        labelText="Enable Notifications"
                        toggled={notifications}
                        onToggle={setNotifications}
                      />
                      <Toggle
                        id="email-alerts"
                        labelText="Email Alerts"
                        toggled={emailAlerts}
                        onToggle={setEmailAlerts}
                      />
                    </FormGroup>
                    <Button kind="danger">Delete Account</Button>
                  </Stack>
                </Form>
              </AccordionItem>
            </Accordion>
          </Stack>
        </Column>
      </Grid>
    </div>
  );
}

