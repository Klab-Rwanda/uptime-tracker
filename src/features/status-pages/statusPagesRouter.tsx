import type { RouteObject } from 'react-router-dom';
import { StatusPagesListPage } from './pages/StatusPagesListPage';
import { StatusPageEditorPage } from './pages/StatusPageEditorPage';

/** Signed-in management routes (nested under the workspace layout). */
export const statusPagesRoutes: RouteObject[] = [
  { path: '/status-pages', element: <StatusPagesListPage /> },
  { path: '/status-pages/new', element: <StatusPageEditorPage /> },
  { path: '/status-pages/:pageId/edit', element: <StatusPageEditorPage /> },
];
