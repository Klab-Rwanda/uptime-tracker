import { Link } from 'react-router-dom';
import { buttonClasses } from '../ui/styles';
import { Logo } from '../ui/Logo';

/** Shown for unknown addresses, and for the super admin area to everyone else. */
export const NotFoundPage = () => (
  <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
    <div className="text-center">
      <div className="mb-7 flex justify-center"><Logo /></div>
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">404</p>
      <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">Page not found</h1>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Check the address, or go back to your dashboard.</p>
      <Link to="/dashboard" className={`${buttonClasses.primary} mt-6`}>
        Go to dashboard
      </Link>
    </div>
  </div>
);
