import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Onboarding } from './components/Onboarding';
import { MainLayout } from './layouts/MainLayout';
import { Signup } from './pages/Signup';
import { Login } from './pages/Login';
import { DashboardNew } from './pages/DashboardNew';
import { Requests } from './pages/Requests';
import { Policies } from './pages/Policies';
import { RedactionEngine } from './pages/RedactionEngine';
import { RoutingRules } from './pages/RoutingRules';
import { ApiKeysNew } from './pages/ApiKeysNew';
import { Analytics } from './pages/Analytics';
import { Logs } from './pages/Logs';
import { Settings } from './pages/Settings';
import { Docs } from './pages/Docs';
import styles from './App.module.scss';

function AppRoutes() {
  const { user, loading } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    console.log('[AppRoutes] Auth state:', { user: !!user, loading });
    // Check if user has completed onboarding
    if (user && !localStorage.getItem('onboarding_completed')) {
      setShowOnboarding(true);
    }
  }, [user, loading]);

  const handleOnboardingComplete = () => {
    localStorage.setItem('onboarding_completed', 'true');
    setShowOnboarding(false);
  };

  // Show loading state
  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingContent}>
          <h1>Loading...</h1>
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Onboarding open={showOnboarding} onComplete={handleOnboardingComplete} />
      <Routes>
        <Route path="/signup" element={user ? <Navigate to="/dashboard" /> : <Signup />} />
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout>
                <DashboardNew />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Requests />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/policies"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Policies />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/redaction"
          element={
            <ProtectedRoute>
              <MainLayout>
                <RedactionEngine />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/routing"
          element={
            <ProtectedRoute>
              <MainLayout>
                <RoutingRules />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/api-keys"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ApiKeysNew />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Analytics />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/logs"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Logs />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Settings />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/docs"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Docs />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </>
  );
}

function App() {
  console.log('[App] Component rendering');

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
