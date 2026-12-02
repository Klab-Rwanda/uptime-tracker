import { RouteObject } from 'react-router-dom';
import { LegacyRouteRedirect } from '../../components/layout/LegacyRouteRedirect';
import {
  PlatformListPage,
  PlatformAddPage,
  PlatformEditPage,
  PlatformDetailsPage,
} from './pages';

/**
 * Platform feature routes.
 * All platform management routes are defined here and kept feature-scoped.
 */
export const platformRoutes: RouteObject[] = [
  {
    path: '/monitor',
    element: <PlatformListPage />,
  },
  {
    path: '/monitor/add',
    element: <PlatformAddPage />,
  },
  {
    path: '/monitor/edit/:platformId',
    element: <PlatformEditPage />,
  },
  {
    path: '/monitor/:platformId',
    element: <PlatformDetailsPage />,
  },
];

platformRoutes.push({ path: '/platforms/*', element: <LegacyRouteRedirect from="/platforms" to="/monitor" /> });
