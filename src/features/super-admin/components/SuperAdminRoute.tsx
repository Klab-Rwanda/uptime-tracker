import type { ReactNode } from 'react';
import { useSuperAdmin } from '../../../contexts/SuperAdminContext';
import { NotFoundPage } from '../../../components/layout/NotFoundPage';
import { ErrorState, LoadingState } from '../../../components/ui/Feedback';

/** Renders its children only after the backend has confirmed super admin access. */
export const SuperAdminRoute = ({ children }: { children: ReactNode }) => {
  const { status, recheck } = useSuperAdmin();

  if (status === 'granted') return <>{children}</>;
  if (status === 'denied') return <NotFoundPage />;
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
      {status === 'checking' ? (
        <LoadingState />
      ) : (
        <div className="mx-auto max-w-xl">
          <ErrorState
            title="This page couldn't be loaded"
            message="We couldn't reach the server. Please try again in a moment."
            onRetry={() => void recheck()}
          />
        </div>
      )}
    </div>
  );
};
