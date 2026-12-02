import { RouteObject } from 'react-router-dom';
import { LegacyRouteRedirect } from '../../components/layout/LegacyRouteRedirect';
import {
  ClientListPage,
  ClientAddPage,
  ClientEditPage,
  ClientDetailsPage,
  SettingsPage,
  CompanyTeamPage,
  OverviewPage,
} from './pages';

/**
 * Client feature routes.
 * All client management routes are defined here and kept feature-scoped.
 * Routes are relative and designed to be nested under the root WorkspaceLayout.
 */
export const clientRoutes: RouteObject[] = [
  {
    path: 'dashboard',
    element: <OverviewPage />,
  },
  {
    path: 'projects',
    element: <ClientListPage />,
  },
  {
    path: 'projects/add',
    element: <ClientAddPage />,
  },
  {
    path: 'projects/edit/:clientId',
    element: <ClientEditPage />,
  },
  {
    path: 'projects/:clientId',
    element: <ClientDetailsPage />,
  },
  {
    path: 'settings',
    element: <SettingsPage />,
  },
  {
    path: 'company/team',
    element: <CompanyTeamPage />,
  },
];

clientRoutes.push({ path: 'clients/*', element: <LegacyRouteRedirect from="/clients" to="/projects" /> });
