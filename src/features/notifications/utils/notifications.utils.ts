const TYPE_LABELS: Record<string, string> = { downtime: 'Downtime', recovery: 'Recovery' };
const TYPE_COLORS: Record<string, string> = {
  downtime: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  recovery: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
};

export const notificationTypeLabel = (type: string): string => TYPE_LABELS[type] ?? type;
export const notificationTypeColor = (type: string): string =>
  TYPE_COLORS[type] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';

export const notificationStatusLabel = (status: string): string => (status === 'unread' ? 'Unread' : 'Read');
export const notificationStatusColor = (status: string): string =>
  status === 'unread'
    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300';

export const formatDateTime = (isoString: string): string =>
  new Date(isoString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const timeAgo = (isoString: string): string => {
  const seconds = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (Number.isNaN(seconds)) return '';
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};

export const CHANNEL_TYPE_LABELS: Record<string, string> = { email: 'Email', slack: 'Slack', webhook: 'Webhook' };
