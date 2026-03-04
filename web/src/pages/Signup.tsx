import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Button,
  TextInput,
  Form,
  FormGroup,
  Tile,
  Stack,
  Heading,
  InlineNotification,
  CodeSnippet,
} from '@carbon/react';
import { useAuth } from '../contexts/AuthContext';
import { Copy } from '@carbon/icons-react';
import styles from './Signup.module.scss';

export function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [useCase, setUseCase] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [companyNameError, setCompanyNameError] = useState('');

  // Validate email format
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate password
  const validatePassword = (password: string): boolean => {
    return password.length >= 8;
  };

  // Handle email blur (client-side validation)
  const handleEmailBlur = () => {
    if (email && !validateEmail(email)) {
      console.warn('[Signup] Email blur validation failed', { email });
      setEmailError('Enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  // Handle password blur (client-side validation)
  const handlePasswordBlur = () => {
    if (password && !validatePassword(password)) {
      console.warn('[Signup] Password blur validation failed', { passwordLength: password.length });
      setPasswordError('Password must be at least 8 characters');
    } else {
      setPasswordError('');
    }
  };

  // Handle company name blur
  const handleCompanyNameBlur = () => {
    if (!companyName.trim()) {
      console.warn('[Signup] Company name validation failed: Empty');
      setCompanyNameError('Company name is required');
    } else {
      setCompanyNameError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('[Signup] Form submitted', {
      email,
      hasPassword: !!password,
      companyName,
      useCase
    });

    setLoading(true);
    setError('');
    setEmailError('');
    setPasswordError('');
    setCompanyNameError('');

    // Client-side validation
    let hasErrors = false;

    if (!email) {
      console.warn('[Signup] Validation failed: Email is required');
      setEmailError('Email is required');
      hasErrors = true;
    } else if (!validateEmail(email)) {
      console.warn('[Signup] Validation failed: Invalid email format', { email });
      setEmailError('Enter a valid email address');
      hasErrors = true;
    }

    if (!password) {
      console.warn('[Signup] Validation failed: Password is required');
      setPasswordError('Password is required');
      hasErrors = true;
    } else if (!validatePassword(password)) {
      console.warn('[Signup] Validation failed: Password too short', { passwordLength: password.length });
      setPasswordError('Password must be at least 8 characters');
      hasErrors = true;
    }

    if (!companyName.trim()) {
      console.warn('[Signup] Validation failed: Company name is required');
      setCompanyNameError('Company name is required');
      hasErrors = true;
    }

    if (hasErrors) {
      console.error('[Signup] Client-side validation failed, aborting submission');
      setLoading(false);
      return;
    }

    console.log('[Signup] Client-side validation passed, calling register API...');

    try {
      const result = await register(email, password, companyName, useCase);
      console.log('[Signup] Registration successful', {
        userId: result.user?.id,
        companyId: result.company?.id,
        hasApiKey: !!result.apiKey,
        hasToken: !!result.token
      });

      if (result.apiKey) {
        console.log('[Signup] API key received, showing success screen');
        setApiKey(result.apiKey);
        setSuccess(true);
      } else {
        console.log('[Signup] No API key in response, redirecting to dashboard');
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('[Signup] Registration failed:', {
        error: err,
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        statusText: err?.response?.statusText,
        url: err?.config?.url,
        method: err?.config?.method,
        networkError: err?.networkError,
        code: err?.code,
      });

      // Handle network errors with helpful message
      let errorMessage: string;
      if (err?.networkError || err?.code === 'ERR_NETWORK' || err?.message === 'Network Error') {
        errorMessage = err?.userMessage || 'Cannot connect to server. Please make sure the server is running on port 3000.';
        console.error('[Signup] Network error detected - server may not be running');
      } else {
        errorMessage = err?.response?.data?.error?.message ||
          err?.message ||
          'Registration failed';
      }

      console.error('[Signup] Error message to display:', errorMessage);
      setError(errorMessage);

      // Clear password on error
      setPassword('');
    } finally {
      setLoading(false);
      console.log('[Signup] Form submission completed');
    }
  };

  const copyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    console.log('[Signup] API key copied to clipboard');
  };

  if (success && apiKey) {
    return (
      <div className={styles.successContainer}>
        <Tile>
          <Stack gap={6}>
            <Heading>Welcome to SentinelLayer!</Heading>
            <p>Your account has been created successfully.</p>

            <div>
              <Heading className={styles.headingSmall}>
                Your API Key (Save this - you won't see it again!)
              </Heading>
              <div className={styles.apiKeyDisplay}>
                <span className={styles.apiKeyText}>{apiKey}</span>
                <Button
                  kind="ghost"
                  size="sm"
                  onClick={copyApiKey}
                  renderIcon={Copy}
                >
                  Copy
                </Button>
              </div>
            </div>

            <div>
              <Heading className={styles.headingSmall}>
                Quick Start
              </Heading>
              <p>Use this API key to authenticate your requests:</p>
              <CodeSnippet type="multi">
                {`curl -X POST http://localhost:3000/v1/chat/completions \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [{"role": "user", "content": "Hello"}],
    "model": "gpt-3.5-turbo"
  }'`}
              </CodeSnippet>
            </div>

            <Button onClick={() => navigate('/dashboard')} size="lg">
              Go to Dashboard
            </Button>
          </Stack>
        </Tile>
      </div>
    );
  }

  return (
    <div className={styles.signupContainer}>
      <Tile className={styles.signupTile}>
        <Stack gap={6}>
          <Heading>Create account</Heading>

          {error && (
            <InlineNotification
              kind="error"
              title="Error"
              subtitle={error}
              onClose={() => {
                console.log('[Signup] Error notification closed');
                setError('');
              }}
            />
          )}

          <Form onSubmit={handleSubmit}>
            <Stack gap={6}>
              <FormGroup legendText="Account Information">
                <TextInput
                  id="email"
                  labelText="Email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  onBlur={handleEmailBlur}
                  invalid={!!emailError}
                  invalidText={emailError}
                  required
                  autoFocus
                  placeholder="Enter your email"
                />

                <TextInput
                  id="password"
                  labelText="Password"
                  type="password"
                  value={password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  onBlur={handlePasswordBlur}
                  invalid={!!passwordError}
                  invalidText={passwordError}
                  required
                  placeholder="Enter your password (min 8 characters)"
                  helperText="Password must be at least 8 characters"
                />
              </FormGroup>

              <FormGroup legendText="Company Information">
                <TextInput
                  id="companyName"
                  labelText="Company Name"
                  type="text"
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    setCompanyNameError('');
                  }}
                  onBlur={handleCompanyNameBlur}
                  invalid={!!companyNameError}
                  invalidText={companyNameError}
                  required
                  placeholder="Enter your company name"
                />

                <TextInput
                  id="useCase"
                  labelText="Use Case (Optional)"
                  type="text"
                  value={useCase}
                  onChange={(e) => setUseCase(e.target.value)}
                  placeholder="Describe your use case"
                  helperText="Optional: How do you plan to use SentinelLayer?"
                />
              </FormGroup>

              <Button
                type="submit"
                size="lg"
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Create account'}
              </Button>

              <div className={styles.divider}>
                Already have an account? <Link to="/login">Log in</Link>
              </div>
            </Stack>
          </Form>
        </Stack>
      </Tile>
    </div>
  );
}
