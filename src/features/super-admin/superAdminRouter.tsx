import { Navigate, type RouteObject } from 'react-router-dom';
import { AdminActionsPage } from './pages/AdminActionsPage';
import { AdminOrganizationPage } from './pages/AdminOrganizationPage';
import { AdminOrganizationsPage } from './pages/AdminOrganizationsPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminUserPage } from './pages/AdminUserPage';
import { AdminUsersPage } from './pages/AdminUsersPage';

/** Super admin pages, relative to /admin. */
export const superAdminRoutes: RouteObject[] = [
  { index: true, element: <AdminOverviewPage /> },
  { path: 'organizations', element: <AdminOrganizationsPage /> },
  { path: 'organizations/:organizationId', element: <AdminOrganizationPage /> },
  { path: 'users', element: <AdminUsersPage /> },
  { path: 'users/:userId', element: <AdminUserPage /> },
  { path: 'actions', element: <AdminActionsPage /> },
  // The separate admin sign-in page is gone; everyone uses /login.
  { path: 'login', element: <Navigate to="/admin" replace /> },
];
