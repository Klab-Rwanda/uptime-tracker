import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Notification } from '../types/notifications.types';
import { formatDateTime, timeAgo } from '../utils/notifications.utils';

interface NotificationTableProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
}

/** A list of alerts, unread first-class, linking to their details. */
export const NotificationTable = ({ notifications, onMarkAsRead }: NotificationTableProps) => (
  <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
    {notifications.map((n) => {
      const unread = n.status === 'unread';
      const Icon = n.type === 'downtime' ? AlertCircle : CheckCircle2;
      return (
        <li key={n.id} className={unread ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : 'bg-white dark:bg-gray-800'}>
          <div className="flex items-start gap-3 px-4 py-4">
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                n.type === 'downtime'
                  ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                  : 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400'
              }`}
            >
              <Icon size={17} />
            </span>
            <Link to={`/notifications/${encodeURIComponent(n.id)}`} className="min-w-0 flex-1" onClick={() => unread && onMarkAsRead(n.id)}>
              <span className="flex items-center gap-2">
                {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600" aria-label="Unread" />}
                <span className={`truncate text-sm ${unread ? 'font-semibold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'}`}>
                  {n.title}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-sm text-gray-500 dark:text-gray-400">{n.message}</span>
              <span className="mt-1 block text-xs text-gray-400" title={formatDateTime(n.timestamp)}>
                {timeAgo(n.timestamp)}
              </span>
            </Link>
            {unread && (
              <button
                type="button"
                onClick={() => onMarkAsRead(n.id)}
                className="shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Mark as read
              </button>
            )}
          </div>
        </li>
      );
    })}
  </ul>
);
