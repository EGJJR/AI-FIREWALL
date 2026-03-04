import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { InlineLoading, Stack, Heading } from '@carbon/react';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f4f4f4',
      }}>
        <Stack gap={4} style={{ textAlign: 'center' }}>
          <Heading>Loading...</Heading>
          <InlineLoading description="Checking authentication..." />
        </Stack>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

