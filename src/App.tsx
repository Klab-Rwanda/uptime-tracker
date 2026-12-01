import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom';
import { platformRoutes } from './features/platform';
import { clientRoutes } from './features/client';
import { logsIncidentsRoutes } from './features/logs-incidents';
import { notificationsRoutes } from './features/notifications';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { WorkspaceLayout } from './components/layout';
import { ProtectedRoute } from './features/auth/components/ProtectedRoute';
import { LoginPage } from './features/auth/pages/LoginPage';
import { SignUpPage } from './features/auth/pages/SignUpPage';
import { ForgotPasswordPage } from './features/auth/pages/ForgotPasswordPage';
import { statusPagesRoutes } from './features/status-pages/statusPagesRouter';
import { PublicStatusPage } from './features/status-pages/pages/PublicStatusPage';
import { adminRoutes } from './features/admin/adminRouter';
import { AcceptInvitationPage } from './features/admin/pages/AcceptInvitationPage';

const protectedAppRoutes = [
  ...platformRoutes,
  ...clientRoutes,
  ...logsIncidentsRoutes,
  ...notificationsRoutes,
  ...statusPagesRoutes,
  ...adminRoutes,
];

const acceptInvitation = (
  <ProtectedRoute>
    <AcceptInvitationPage />
  </ProtectedRoute>
);

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ThemeProvider>
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      </ThemeProvider>
    ),
    children: [
      {
        path: '',
        element: (
          <ProtectedRoute>
            <WorkspaceLayout />
          </ProtectedRoute>
        ),
        children: protectedAppRoutes,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'signup',
        element: <SignUpPage />,
      },
      {
        path: 'forgot-password',
        element: <ForgotPasswordPage />,
      },
      // Public status page: no sign-in required.
      { path: 'status/:slug', element: <PublicStatusPage /> },
      // Invitation links from emails. Several shapes are accepted because the
      // backend's email template decides the exact link format.
      { path: 'invitations/accept', element: acceptInvitation },
      { path: 'invitations/:token', element: acceptInvitation },
      { path: 'invite/:token', element: acceptInvitation },
      { path: 'accept-invitation', element: acceptInvitation },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
