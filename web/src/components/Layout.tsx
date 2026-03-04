import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Header,
  HeaderName,
  HeaderNavigation,
  HeaderMenuItem,
  HeaderGlobalBar,
  HeaderGlobalAction,
  Content,
} from '@carbon/react';
import { Logout } from '@carbon/icons-react';
import { useAuth } from '../contexts/AuthContext';

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, company } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <Header aria-label="SentinelLayer">
        <HeaderName 
          href="#" 
          prefix="Sentinel"
          onClick={(e) => {
            e.preventDefault();
            navigate('/dashboard');
          }}
        >
          Layer
        </HeaderName>
        <HeaderNavigation aria-label="SentinelLayer">
          <HeaderMenuItem
            isActive={isActive('/dashboard')}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </HeaderMenuItem>
          <HeaderMenuItem
            isActive={isActive('/dashboard/keys')}
            onClick={() => navigate('/dashboard/keys')}
          >
            API Keys
          </HeaderMenuItem>
          <HeaderMenuItem
            isActive={isActive('/dashboard/usage')}
            onClick={() => navigate('/dashboard/usage')}
          >
            Usage
          </HeaderMenuItem>
          <HeaderMenuItem
            isActive={isActive('/docs')}
            onClick={() => navigate('/docs')}
          >
            Docs
          </HeaderMenuItem>
        </HeaderNavigation>
        <HeaderGlobalBar>
          {company && (
            <div style={{ padding: '0 1rem', display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: '0.875rem', color: '#c6c6c6' }}>{company.name}</span>
            </div>
          )}
          <HeaderGlobalAction
            aria-label="Logout"
            onClick={handleLogout}
            tooltipAlignment="end"
          >
            <Logout />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>
      <Content>{children}</Content>
    </>
  );
}

