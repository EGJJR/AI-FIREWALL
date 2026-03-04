import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/auth';
import type { AuthResponse } from '../services/auth';

interface AuthContextType {
  user: AuthResponse['user'] | null;
  company: AuthResponse['company'] | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, companyName: string, useCase?: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthResponse['user'] | null>(null);
  const [company, setCompany] = useState<AuthResponse['company'] | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      if (!authService.isAuthenticated()) {
        setLoading(false);
        return;
      }

      const data = await authService.getMe();
      setUser(data.user);
      setCompany(data.company);
    } catch (error: any) {
      console.log('[AuthContext] Not authenticated or auth check failed:', error?.message);
      localStorage.removeItem('token');
      setUser(null);
      setCompany(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authService.login({ email, password });
    setUser(data.user);
    setCompany(data.company);
  };

  const register = async (email: string, password: string, companyName: string, useCase?: string) => {
    const data = await authService.register({ email, password, companyName, useCase });
    setUser(data.user);
    setCompany(data.company);
    return data; // Return data so signup page can access apiKey
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setCompany(null);
  };

  return (
    <AuthContext.Provider value={{ user, company, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

