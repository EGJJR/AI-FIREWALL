// Main layout with SideNav and Header
import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Header,
  HeaderName,
  HeaderNavigation,
  HeaderMenuItem,
  HeaderGlobalBar,
  HeaderGlobalAction,
  SideNav,
  SideNavItems,
  SideNavLink,
  Content,
  Theme,
  Toggle,
  Breadcrumb,
  BreadcrumbItem,
} from '@carbon/react';
import {
  Dashboard,
  View,
  Settings,
  Document,
  Key,
  Policy,
  Router,
  Analytics,
  List,
  Logout,
  Notification,
  Search,
  User,
} from '@carbon/icons-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../store/useStore';
import styles from './MainLayout.module.scss';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, company } = useAuth();
  const { darkMode, setDarkMode } = useStore();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Dashboard },
    { path: '/requests', label: 'Requests', icon: View },
    { path: '/policies', label: 'Policies', icon: Policy },
    { path: '/redaction', label: 'Redaction Engine', icon: Settings },
    { path: '/routing', label: 'Routing Rules', icon: Router },
    { path: '/api-keys', label: 'API Keys', icon: Key },
    { path: '/analytics', label: 'Analytics', icon: Analytics },
    { path: '/logs', label: 'Logs', icon: List },
    { path: '/settings', label: 'Settings', icon: Settings },
    { path: '/docs', label: 'Documentation', icon: Document },
  ];

  return (
    <Theme theme={darkMode ? 'g100' : 'g10'}>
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
            isActive={isActive('/requests')}
            onClick={() => navigate('/requests')}
          >
            Requests
          </HeaderMenuItem>
          <HeaderMenuItem
            isActive={isActive('/analytics')}
            onClick={() => navigate('/analytics')}
          >
            Analytics
          </HeaderMenuItem>
        </HeaderNavigation>
        <HeaderGlobalBar>
          <HeaderGlobalAction
            aria-label="Search"
            tooltipAlignment="end"
            onClick={() => { }}
          >
            <Search size={20} />
          </HeaderGlobalAction>
          <HeaderGlobalAction
            aria-label="Notifications"
            tooltipAlignment="end"
            onClick={() => { }}
          >
            <Notification size={20} />
          </HeaderGlobalAction>
          {company && (
            <div className={styles.companyInfo}>
              <span className={styles.companyName}>{company.name}</span>
            </div>
          )}
          <div className={styles.darkModeToggle}>
            <Toggle
              id="dark-mode-toggle"
              labelA="Light"
              labelB="Dark"
              toggled={darkMode}
              onToggle={setDarkMode}
              size="sm"
            />
          </div>
          <HeaderGlobalAction
            aria-label="User"
            tooltipAlignment="end"
            onClick={() => { }}
          >
            <User size={20} />
          </HeaderGlobalAction>
          <HeaderGlobalAction
            aria-label="Logout"
            tooltipAlignment="end"
            onClick={handleLogout}
          >
            <Logout size={20} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>
      <div className={styles.mainContainer}>
        <SideNav
          aria-label="Side navigation"
          expanded={true}
          isPersistent={false}
        >
          <SideNavItems>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <SideNavLink
                  key={item.path}
                  href="#"
                  isActive={isActive(item.path)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.path);
                  }}
                  renderIcon={Icon}
                >
                  {item.label}
                </SideNavLink>
              );
            })}
          </SideNavItems>
        </SideNav>
        <Content className={styles.contentArea}>
          <div className={styles.breadcrumbContainer}>
            <Breadcrumb>
              <BreadcrumbItem>
                <a href="#" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>
                  Home
                </a>
              </BreadcrumbItem>
              {location.pathname !== '/dashboard' && (
                <BreadcrumbItem isCurrentPage>
                  {navItems.find(item => location.pathname.startsWith(item.path))?.label || 'Page'}
                </BreadcrumbItem>
              )}
            </Breadcrumb>
          </div>
          {children}
        </Content>
      </div>
    </Theme>
  );
}

