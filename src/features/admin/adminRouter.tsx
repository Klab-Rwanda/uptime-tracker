import type { RouteObject } from 'react-router-dom';
import { ApiKeysPage } from './pages/ApiKeysPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { MaintenancePage } from '../maintenance/pages/MaintenancePage';

/** Signed-in workspace routes for maintenance and organization admin tools. */
export const adminRoutes: RouteObject[] = [
  { path: '/maintenance', element: <MaintenancePage /> },
  { path: '/api-keys', element: <ApiKeysPage /> },
  { path: '/activity', element: <AuditLogPage /> },
];
