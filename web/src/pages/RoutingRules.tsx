// Routing Rules page
import { useState } from 'react';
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
  FormGroup,
  TextInput,
  Select,
  SelectItem,
  Checkbox,
  Toggle,
} from '@carbon/react';
import { Add, Edit, TrashCan } from '@carbon/icons-react';
import { useStore } from '../store/useStore';
import type { RoutingRule } from '../types';

export function RoutingRules() {
  const { routingRules, policies, addRoutingRule, updateRoutingRule, deleteRoutingRule } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<RoutingRule | null>(null);
  const [formData, setFormData] = useState<Partial<RoutingRule>>({
    name: '',
    ruleType: 'model',
    condition: '',
    destinationModel: 'openai',
    policies: [],
    status: 'active',
  });

  const handleOpenModal = (rule?: RoutingRule) => {
    if (rule) {
      setEditingRule(rule);
      setFormData(rule);
    } else {
      setEditingRule(null);
      setFormData({
        name: '',
        ruleType: 'model',
        condition: '',
        destinationModel: 'openai',
        policies: [],
        status: 'active',
      });
    }
    setShowModal(true);
  };

  const handleSave = () => {
    if (editingRule) {
      updateRoutingRule(editingRule.id, formData);
    } else {
      addRoutingRule({
        id: `rule_${Date.now()}`,
        name: formData.name!,
        ruleType: formData.ruleType!,
        condition: formData.condition!,
        destinationModel: formData.destinationModel!,
        policies: formData.policies!,
        status: formData.status!,
      });
    }
    setShowModal(false);
    setEditingRule(null);
  };

  return (
    <div style={{ padding: '2rem' }}>
      <Grid fullWidth>
        <Column lg={16} md={8} sm={4}>
          <Stack gap={6}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Heading>Routing Rules</Heading>
              <Button
                onClick={() => handleOpenModal()}
                renderIcon={Add}
              >
                Create Routing Rule
              </Button>
            </div>

            <Tile>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeader>Rule Name</TableHeader>
                    <TableHeader>Rule Type</TableHeader>
                    <TableHeader>Condition</TableHeader>
                    <TableHeader>Destination Model</TableHeader>
                    <TableHeader>Policies Applied</TableHeader>
                    <TableHeader>Status</TableHeader>
                    <TableHeader>Actions</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {routingRules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell>{rule.name}</TableCell>
                      <TableCell>
                        <Tag type="blue" size="sm">{rule.ruleType}</Tag>
                      </TableCell>
                      <TableCell>
                        <code style={{ fontSize: '0.75rem' }}>{rule.condition}</code>
                      </TableCell>
                      <TableCell>
                        <Tag type="green" size="sm">{rule.destinationModel}</Tag>
                      </TableCell>
                      <TableCell>
                        {rule.policies.length > 0 ? (
                          <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                            {rule.policies.map((policyId) => {
                              const policy = policies.find((p) => p.id === policyId);
                              return policy ? (
                                <Tag key={policyId} type="gray" size="sm">{policy.name}</Tag>
                              ) : null;
                            })}
                          </div>
                        ) : (
                          <span style={{ color: '#525252' }}>None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Tag type={rule.status === 'active' ? 'green' : 'gray'} size="sm">
                          {rule.status}
                        </Tag>
                      </TableCell>
                      <TableCell>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <Button
                            kind="ghost"
                            size="sm"
                            hasIconOnly
                            iconDescription="Edit"
                            onClick={() => handleOpenModal(rule)}
                            renderIcon={Edit}
                          />
                          <Button
                            kind="ghost"
                            size="sm"
                            hasIconOnly
                            iconDescription="Delete"
                            onClick={() => deleteRoutingRule(rule.id)}
                            renderIcon={TrashCan}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Tile>
          </Stack>
        </Column>
      </Grid>

      {/* Create/Edit Modal */}
      <Modal
        open={showModal}
        onRequestClose={() => {
          setShowModal(false);
          setEditingRule(null);
        }}
        modalHeading={editingRule ? 'Edit Routing Rule' : 'Create Routing Rule'}
        primaryButtonText={editingRule ? 'Save' : 'Create'}
        secondaryButtonText="Cancel"
        onRequestSubmit={handleSave}
      >
        <Form>
          <Stack gap={4}>
            <TextInput
              id="rule-name"
              labelText="Rule Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., OpenAI GPT-4 Route"
            />
            <Select
              id="rule-type"
              labelText="Rule Type"
              helperText="Type of routing rule condition"
              value={formData.ruleType}
              onChange={(e) => setFormData({ ...formData, ruleType: e.target.value as RoutingRule['ruleType'] })}
              size="md"
            >
              <SelectItem value="model" text="Model" />
              <SelectItem value="endpoint" text="Endpoint" />
              <SelectItem value="condition" text="Custom Condition" />
            </Select>
            <TextInput
              id="condition"
              labelText="Condition"
              value={formData.condition}
              onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
              placeholder="e.g., model == 'gpt-4'"
              helperText="Enter the condition that triggers this routing rule"
            />
            <Select
              id="destination-model"
              labelText="Destination Model"
              helperText="LLM provider to route requests to"
              value={formData.destinationModel}
              onChange={(e) => setFormData({ ...formData, destinationModel: e.target.value as RoutingRule['destinationModel'] })}
              size="md"
            >
              <SelectItem value="openai" text="OpenAI" />
              <SelectItem value="anthropic" text="Anthropic" />
              <SelectItem value="local" text="Local Llama" />
            </Select>
            <FormGroup legendText="Policies to Apply">
              {policies.map((policy) => (
                <Checkbox
                  key={policy.id}
                  id={`policy-${policy.id}`}
                  labelText={policy.name}
                  checked={formData.policies?.includes(policy.id)}
                  onChange={(_, { checked }) => {
                    const currentPolicies = formData.policies || [];
                    setFormData({
                      ...formData,
                      policies: checked
                        ? [...currentPolicies, policy.id]
                        : currentPolicies.filter((id) => id !== policy.id),
                    });
                  }}
                />
              ))}
            </FormGroup>
            <Toggle
              id="rule-status"
              labelText="Active"
              toggled={formData.status === 'active'}
              onToggle={(checked) => setFormData({ ...formData, status: checked ? 'active' : 'inactive' })}
            />
          </Stack>
        </Form>
      </Modal>
    </div>
  );
}

