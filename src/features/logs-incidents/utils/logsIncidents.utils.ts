export const formatDateTime = (dateString: string): string =>
  new Date(dateString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatDuration = (seconds: number | null | undefined): string => {
  if (seconds === null || seconds === undefined) return '—';
  const total = Math.max(0, Math.round(seconds));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

const SEVERITY_LABELS: Record<string, string> = { INFO: 'Success', WARNING: 'Pending', ERROR: 'Failure' };
const SEVERITY_COLORS: Record<string, string> = {
  INFO: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  WARNING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  ERROR: 'bg-red-100 px-3.5 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

export const severityLabel = (level: string): string => SEVERITY_LABELS[level] ?? level;
export const severityColor = (level: string): string =>
  SEVERITY_COLORS[level] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';

const INCIDENT_LABELS: Record<string, string> = { open: 'Open', acknowledged: 'Acknowledged', resolved: 'Resolved' };
const INCIDENT_COLORS: Record<string, string> = {
  open: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  acknowledged: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  resolved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
};

export const incidentStatusLabel = (status: string): string => INCIDENT_LABELS[status] ?? status;
export const incidentStatusColor = (status: string): string =>
  INCIDENT_COLORS[status] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';

const EVENT_LABELS: Record<string, string> = {
  opened: 'Incident opened',
  created: 'Incident opened',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
  note: 'Note added',
  notification_sent: 'Alert sent',
  notified: 'Alert sent',
  status_change: 'Status changed',
};

export const timelineEventLabel = (type: string): string =>
  EVENT_LABELS[type] ?? type.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
