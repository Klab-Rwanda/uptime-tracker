import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useNotification } from '../hooks/useNotification';
import { formatDateTime, timeAgo } from '../utils/notifications.utils';
import { NotificationTypeBadge } from '../components/NotificationTypeBadge';
import { ErrorState, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';

export const NotificationsDetailsPage = () => {
  const { notificationId = '' } = useParams<{ notificationId: string }>();
  const id = decodeURIComponent(notificationId);
  const { notification, loading, error, reload, markAsRead } = useNotification(id);

  // Opening a notification marks it as read.
  useEffect(() => {
    if (notification?.status === 'unread') void markAsRead();
  }, [notification?.status, markAsRead]);

  if (loading) return <LoadingState label="Loading notification…" />;

  if (error || !notification) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState
          title="Notification unavailable"
          message={error ?? 'This notification no longer exists.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <Link to="/notifications" className={buttonClasses.secondary}>
              Back to notifications
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/notifications" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
          <ArrowLeft size={14} />
          Notifications
        </Link>
        <div className="mb-6 mt-3">
          <NotificationTypeBadge type={notification.type} />
          <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{notification.title}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {timeAgo(notification.timestamp)} · {formatDateTime(notification.timestamp)}
          </p>
        </div>

        <div className={`${cardClass} space-y-5 p-6`}>
          <p className="whitespace-pre-wrap text-sm text-gray-900 dark:text-gray-100">{notification.message}</p>
          <dl className="grid gap-4 border-t border-gray-100 pt-5 text-sm dark:border-gray-700 sm:grid-cols-2">
            <div>
              <dt className="text-gray-500 dark:text-gray-400">Source</dt>
              <dd className="mt-1">
                {notification.platformId ? (
                  <Link to={`/monitor/${notification.platformId}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                    {notification.platformName ?? 'View monitor'}
                  </Link>
                ) : (
                  <span className="text-gray-700 dark:text-gray-300">
                    {notification.projectId ? 'Project incident' : 'No linked monitor'}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">Incident</dt>
              <dd className="mt-1">
                <Link to={`/incidents/${notification.incidentId}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                  {notification.incidentTitle}
                </Link>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};
