// Onboarding flow component
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Modal,
  ProgressIndicator,
  ProgressStep,
  Button,
  Stack,
  Heading,
  InlineNotification,
  Form,
  FormGroup,
  TextInput,
} from '@carbon/react';

interface OnboardingProps {
  open: boolean;
  onComplete: () => void;
}

export function Onboarding({ open, onComplete }: OnboardingProps) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [provider, setProvider] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  const steps = [
    { id: 'connect-provider', label: 'Connect LLM Provider' },
    { id: 'create-routing', label: 'Create Routing Rules' },
    { id: 'enable-policies', label: 'Enable Redaction Policies' },
    { id: 'test-firewall', label: 'Test Firewall' },
    { id: 'activate-key', label: 'Activate API Key' },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCompletedSteps([...completedSteps, currentStep]);
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const handleStepClick = (step: number) => {
    if (completedSteps.includes(step) || step === currentStep) {
      setCurrentStep(step);
    }
  };

  return (
    <Modal
      open={open}
      onRequestClose={handleSkip}
      modalHeading="Welcome to SentinelLayer"
      primaryButtonText={currentStep === steps.length - 1 ? 'Complete' : 'Next'}
      secondaryButtonText="Skip"
      onRequestSubmit={handleNext}
      onSecondarySubmit={handleSkip}
      size="lg"
    >
      <Stack gap={6}>
        <ProgressIndicator currentIndex={currentStep} vertical={false}>
          {steps.map((step, index) => (
            <ProgressStep
              key={step.id}
              complete={completedSteps.includes(index)}
              current={index === currentStep}
              onClick={() => handleStepClick(index)}
              label={step.label}
            />
          ))}
        </ProgressIndicator>

        {currentStep === 0 && (
          <Stack gap={4}>
            <Heading style={{ fontSize: '1.25rem' }}>Connect LLM Provider</Heading>
            <Form>
              <FormGroup legendText="Provider Configuration">
                <TextInput
                  id="provider"
                  labelText="Provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="OpenAI, Anthropic, or Local"
                />
                <TextInput
                  id="api-key"
                  labelText="Provider API Key (optional)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  type="password"
                  placeholder="Enter your provider API key"
                />
              </FormGroup>
            </Form>
            <InlineNotification
              kind="info"
              title="Note"
              subtitle="You can configure providers later in Settings"
              lowContrast
            />
          </Stack>
        )}

        {currentStep === 1 && (
          <Stack gap={4}>
            <Heading style={{ fontSize: '1.25rem' }}>Create Routing Rules</Heading>
            <p>
              Routing rules determine which LLM provider handles each request based on model, endpoint, or custom conditions.
            </p>
            <Button
              kind="tertiary"
              onClick={() => {
                navigate('/routing');
                onComplete();
              }}
            >
              Go to Routing Rules
            </Button>
          </Stack>
        )}

        {currentStep === 2 && (
          <Stack gap={4}>
            <Heading style={{ fontSize: '1.25rem' }}>Enable Redaction Policies</Heading>
            <p>
              Configure security policies to automatically detect and redact PII, PHI, secrets, and other sensitive data.
            </p>
            <Button
              kind="tertiary"
              onClick={() => {
                navigate('/policies');
                onComplete();
              }}
            >
              Go to Policies
            </Button>
          </Stack>
        )}

        {currentStep === 3 && (
          <Stack gap={4}>
            <Heading style={{ fontSize: '1.25rem' }}>Test Firewall</Heading>
            <p>
              Test the firewall by sending a request with sensitive data. The firewall will automatically detect and redact it.
            </p>
            <Button
              kind="tertiary"
              onClick={() => {
                navigate('/dashboard');
                onComplete();
              }}
            >
              Go to Dashboard
            </Button>
          </Stack>
        )}

        {currentStep === 4 && (
          <Stack gap={4}>
            <Heading style={{ fontSize: '1.25rem' }}>Activate API Key</Heading>
            <p>
              Your API key is ready to use! Make sure to save it securely. You can create additional keys from the API Keys page.
            </p>
            <Button
              kind="tertiary"
              onClick={() => {
                navigate('/api-keys');
                onComplete();
              }}
            >
              Go to API Keys
            </Button>
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}

