import { RouteObject } from 'react-router-dom';
import {
  ActiveIncidentsPage,
  LogsListPage,
  IncidentsListPage,
  IncidentDetailsPage,
} from './pages';

/**
 * Logs and Incidents feature routes.
 * All logs/incidents routes are defined here and kept feature-scoped.
 */
export const logsIncidentsRoutes: RouteObject[] = [
  {
    path: '/incidents/active',
    element: <ActiveIncidentsPage />,
  },
  {
    path: '/logs',
    element: <LogsListPage />,
  },
  {
    path: '/incidents',
    element: <IncidentsListPage />,
  },
  {
    path: '/incidents/:incidentId',
    element: <IncidentDetailsPage />,
  },
];
