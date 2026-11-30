import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { NotificationPreferences } from '../components/NotificationPreferences';
import { PageHeader } from '../../../components/ui/Feedback';

export const NotificationsPreferencesPage = () => (
  <div className="px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-3xl">
      <Link to="/notifications" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
        <ArrowLeft size={14} />
        Notifications
      </Link>
      <PageHeader title="Alert channels" description="Choose how your team is told about outages." />
      <NotificationPreferences />
    </div>
  </div>
);
