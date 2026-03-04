// Policies page with Carbon Form + Accordion
import { useState } from 'react';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Accordion,
  AccordionItem,
  Form,
  FormGroup,
  Toggle,
  TextInput,
  NumberInput,
  Dropdown,
  Button,
  Modal,
  Tag,
} from '@carbon/react';
import { Add, Settings } from '@carbon/icons-react';
import { useStore } from '../store/useStore';
import type { Policy } from '../types';

export function Policies() {
  const { policies, updatePolicy, addPolicy, deletePolicy } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPolicy, setNewPolicy] = useState<Partial<Policy>>({
    name: '',
    type: 'pii',
    enabled: true,
    action: 'sanitize',
    threshold: 0.8,
    config: {},
  });

  const handleSavePolicy = (policy: Policy) => {
    updatePolicy(policy.id, policy);
  };

  const handleAddPolicy = () => {
    if (newPolicy.name && newPolicy.type) {
      addPolicy({
        id: `policy_${Date.now()}`,
        name: newPolicy.name,
        type: newPolicy.type as Policy['type'],
        enabled: newPolicy.enabled ?? true,
        action: newPolicy.action ?? 'sanitize',
        threshold: newPolicy.threshold,
        config: newPolicy.config ?? {},
      });
      setShowAddModal(false);
      setNewPolicy({
        name: '',
        type: 'pii',
        enabled: true,
        action: 'sanitize',
        threshold: 0.8,
        config: {},
      });
    }
  };

  // Prepare dropdown items
  const actionItems = [
    { id: 'block', label: 'Block' },
    { id: 'sanitize', label: 'Sanitize' },
    { id: 'warn', label: 'Warn' },
  ];

  const policyTypeItems = [
    { id: 'pii', label: 'PII Detection' },
    { id: 'phi', label: 'PHI Detection' },
    { id: 'prompt_injection', label: 'Prompt Injection' },
    { id: 'toxicity', label: 'Toxicity' },
    { id: 'secrets', label: 'Secrets Detection' },
  ];

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Heading>Security Policies</Heading>
              <Button
                onClick={() => setShowAddModal(true)}
                renderIcon={Add}
              >
                Add Policy
              </Button>
            </div>

            <Tile>
              <Accordion>
                {policies.map((policy) => (
                  <AccordionItem
                    key={policy.id}
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <span>{policy.name}</span>
                        <Tag type={policy.enabled ? 'green' : 'gray'} size="sm">
                          {policy.enabled ? 'Active' : 'Inactive'}
                        </Tag>
                      </div>
                    }
                  >
                    <Form>
                      <Stack gap={4}>
                        <Grid>
                          <Column lg={8} md={4} sm={4}>
                            <FormGroup legendText="Policy Configuration">
                              <Toggle
                                id={`toggle-${policy.id}`}
                                labelText="Enable Policy"
                                toggled={policy.enabled}
                                onToggle={(checked) => handleSavePolicy({ ...policy, enabled: checked })}
                              />
                              <Dropdown
                                id={`action-${policy.id}`}
                                titleText="Action"
                                helperText="Action to take when violation is detected"
                                label="Choose an option"
                                items={actionItems}
                                selectedItem={actionItems.find((item) => item.id === policy.action) || actionItems[1]}
                                onChange={({ selectedItem }) => {
                                  if (selectedItem) {
                                    handleSavePolicy({ ...policy, action: selectedItem.id as Policy['action'] });
                                  }
                                }}
                                size="md"
                              />
                              {policy.threshold !== undefined && (
                                <NumberInput
                                  id={`threshold-${policy.id}`}
                                  label="Threshold"
                                  value={policy.threshold}
                                  min={0}
                                  max={1}
                                  step={0.1}
                                  onChange={(e: any) => handleSavePolicy({ ...policy, threshold: parseFloat(e.target.value) })}
                                />
                              )}
                            </FormGroup>
                          </Column>
                          <Column lg={8} md={4} sm={4}>
                            <FormGroup legendText="Policy Details">
                              <div style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>
                                <div><strong>Type:</strong> {policy.type.toUpperCase()}</div>
                                <div><strong>Status:</strong> {policy.enabled ? 'Active' : 'Inactive'}</div>
                                <div><strong>Action:</strong> {policy.action}</div>
                                {policy.threshold && <div><strong>Threshold:</strong> {policy.threshold}</div>}
                              </div>
                              <Button
                                kind="danger"
                                size="sm"
                                onClick={() => deletePolicy(policy.id)}
                                renderIcon={Settings}
                              >
                                Delete Policy
                              </Button>
                            </FormGroup>
                          </Column>
                        </Grid>
                      </Stack>
                    </Form>
                  </AccordionItem>
                ))}
              </Accordion>
            </Tile>
          </Stack>
        </Column>
      </Grid>

      {/* Add Policy Modal */}
      <Modal
        open={showAddModal}
        onRequestClose={() => setShowAddModal(false)}
        modalHeading="Add New Policy"
        primaryButtonText="Create"
        secondaryButtonText="Cancel"
        onRequestSubmit={handleAddPolicy}
      >
        <Form>
          <Stack gap={4}>
            <TextInput
              id="policy-name"
              labelText="Policy Name"
              value={newPolicy.name}
              onChange={(e) => setNewPolicy({ ...newPolicy, name: e.target.value })}
              placeholder="e.g., PII Redaction Policy"
            />
            <Dropdown
              id="policy-type"
              titleText="Policy Type"
              helperText="Type of security policy to create"
              label="Choose an option"
              items={policyTypeItems}
              selectedItem={policyTypeItems.find((item) => item.id === newPolicy.type) || policyTypeItems[0]}
              onChange={({ selectedItem }) => {
                if (selectedItem) {
                  setNewPolicy({ ...newPolicy, type: selectedItem.id as Policy['type'] });
                }
              }}
              size="md"
            />
            <Dropdown
              id="policy-action"
              titleText="Action"
              helperText="Action to take when violation is detected"
              label="Choose an option"
              items={actionItems}
              selectedItem={actionItems.find((item) => item.id === newPolicy.action) || actionItems[1]}
              onChange={({ selectedItem }) => {
                if (selectedItem) {
                  setNewPolicy({ ...newPolicy, action: selectedItem.id as Policy['action'] });
                }
              }}
              size="md"
            />
            <NumberInput
              id="policy-threshold"
              label="Threshold"
              value={newPolicy.threshold}
              min={0}
              max={1}
              step={0.1}
              onChange={(e: any) => setNewPolicy({ ...newPolicy, threshold: parseFloat(e.target.value) })}
            />
            <Toggle
              id="policy-enabled"
              labelText="Enable Policy"
              toggled={newPolicy.enabled}
              onToggle={(checked) => setNewPolicy({ ...newPolicy, enabled: checked })}
            />
          </Stack>
        </Form>
      </Modal>
    </div>
  );
}

