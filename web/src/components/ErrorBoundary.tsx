// Error Boundary to catch React errors
import { Component, type ReactNode } from 'react';
import { Heading, Stack, Button } from '@carbon/react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Stack gap={4} style={{ maxWidth: '600px' }}>
            <Heading>Something went wrong</Heading>
            <p style={{ color: '#da1e28' }}>
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <pre style={{ 
              padding: '1rem', 
              backgroundColor: '#f4f4f4', 
              borderRadius: '4px',
              overflow: 'auto',
              fontSize: '0.875rem',
            }}>
              {this.state.error?.stack}
            </pre>
            <Button onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </Stack>
        </div>
      );
    }

    return this.props.children;
  }
}





