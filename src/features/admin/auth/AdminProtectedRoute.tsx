import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAdminAuth } from './AdminAuthContext';

export function AdminProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAdminAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-900" role="status" aria-label="Checking admin session" />;
  if (!session) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  return children;
}
