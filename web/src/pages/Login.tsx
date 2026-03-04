// Login page - simplified and fixed
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Column,
  Tile,
  Heading,
  Stack,
  Form,
  FormGroup,
  TextInput,
  Button,
  InlineNotification,
  Link,
} from '@carbon/react';
import { useAuth } from '../contexts/AuthContext';
import styles from './Login.module.scss';

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      console.error('[Login] Error:', err);
      setError(
        err?.response?.data?.error?.message ||
        err?.userMessage ||
        err?.message ||
        'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.loginContainer}>
      <Grid fullWidth className={styles.loginGrid}>
        <Column lg={16} md={8} sm={4}>
          <Tile>
            <Stack gap={6}>
              <Heading>Login to SentinelLayer</Heading>

              {error && (
                <InlineNotification
                  kind="error"
                  title="Login Failed"
                  subtitle={error}
                  onClose={() => setError('')}
                />
              )}

              <Form onSubmit={handleSubmit}>
                <Stack gap={4}>
                  <FormGroup legendText="">
                    <TextInput
                      id="email"
                      labelText="Email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                      disabled={loading}
                    />
                  </FormGroup>
                  <FormGroup legendText="">
                    <TextInput
                      id="password"
                      labelText="Password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      disabled={loading}
                    />
                  </FormGroup>
                  <Button
                    type="submit"
                    disabled={loading || !email || !password}
                    className={styles.submitButton}
                  >
                    {loading ? 'Logging in...' : 'Login'}
                  </Button>
                </Stack>
              </Form>

              <div className={styles.signupPrompt}>
                Don't have an account?{' '}
                <Link
                  href="/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/signup');
                  }}
                >
                  Sign up
                </Link>
              </div>
            </Stack>
          </Tile>
        </Column>
      </Grid>
    </div>
  );
}
