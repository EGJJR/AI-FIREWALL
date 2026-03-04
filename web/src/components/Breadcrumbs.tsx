// Breadcrumb component for navigation
import { useLocation, Link } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem } from '@carbon/react';

export function Breadcrumbs() {
  const location = useLocation();
  const paths = location.pathname.split('/').filter(Boolean);

  const pathMap: Record<string, string> = {
    dashboard: 'Dashboard',
    requests: 'Requests',
    policies: 'Policies',
    redaction: 'Redaction Engine',
    routing: 'Routing Rules',
    'api-keys': 'API Keys',
    analytics: 'Analytics',
    logs: 'Logs',
    settings: 'Settings',
    docs: 'Documentation',
  };

  if (paths.length === 0) {
    return null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbItem>
        <Link to="/dashboard">Home</Link>
      </BreadcrumbItem>
      {paths.map((path, index) => {
        const isLast = index === paths.length - 1;
        const pathName = pathMap[path] || path;
        const pathTo = '/' + paths.slice(0, index + 1).join('/');

        return (
          <BreadcrumbItem key={path} isCurrentPage={isLast}>
            {isLast ? (
              <span>{pathName}</span>
            ) : (
              <Link to={pathTo}>{pathName}</Link>
            )}
          </BreadcrumbItem>
        );
      })}
    </Breadcrumb>
  );
}





