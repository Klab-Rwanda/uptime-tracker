import type { PlatformStatus } from '../types/platform.types';

export const formatDate = (dateString: string): string =>
  new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export const formatDateTime = (dateString: string): string =>
  new Date(dateString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const STATUS_OPTIONS: { value: PlatformStatus; label: string }[] = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'pending', label: 'Waiting for first check' },
  { value: 'paused', label: 'Paused' },
  { value: 'maintenance', label: 'Maintenance' },
];

const LABELS: Record<string, string> = {
  online: 'Online',
  offline: 'Offline',
  pending: 'Pending',
  paused: 'Paused',
  maintenance: 'Maintenance',
};

const COLORS: Record<string, string> = {
  online: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  offline: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  pending: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  paused: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  maintenance: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
};

export const statusLabel = (status: string): string => LABELS[status] ?? 'Unknown';
export const statusColor = (status: string): string => COLORS[status] ?? COLORS.pending;

export const formatResponseTime = (ms: number | null | undefined): string =>
  ms === null || ms === undefined ? '—' : `${ms} ms`;

export const formatInterval = (seconds: number): string => {
  if (seconds % 3600 === 0) return seconds === 3600 ? 'every hour' : `every ${seconds / 3600} hours`;
  if (seconds % 60 === 0) return seconds === 60 ? 'every minute' : `every ${seconds / 60} minutes`;
  return `every ${seconds} seconds`;
};

export const INTERVAL_OPTIONS = [
  { value: 30, label: 'Every 30 seconds' },
  { value: 60, label: 'Every minute' },
  { value: 300, label: 'Every 5 minutes' },
  { value: 600, label: 'Every 10 minutes' },
  { value: 1800, label: 'Every 30 minutes' },
  { value: 3600, label: 'Every hour' },
];

export const TIMEOUT_OPTIONS = [5, 10, 15, 30].map((value) => ({ value, label: `${value} seconds` }));

export const CHECK_TYPES = [
  {
    value: 'http' as const,
    label: 'Website / API (HTTP)',
    targetLabel: 'URL to check',
    placeholder: 'https://example.com',
    hint: 'We request this URL and expect a successful response.',
  },
  {
    value: 'tcp' as const,
    label: 'Server port (TCP)',
    targetLabel: 'Host and port',
    placeholder: 'db.example.com:5432',
    hint: 'We check that the port accepts connections, e.g. a database or mail server.',
  },
  {
    value: 'dns' as const,
    label: 'Domain name (DNS)',
    targetLabel: 'Domain',
    placeholder: 'example.com',
    hint: 'We check that the domain resolves. Enter the domain only, without https://.',
  },
];

export const checkTypeLabel = (type: string) =>
  type === 'tcp' ? 'TCP port' : type === 'dns' ? 'DNS' : type === 'https' ? 'HTTPS' : 'HTTP';

const HOSTNAME = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export const validatePlatformForm = (data: {
  checkType: 'http' | 'tcp' | 'dns';
  name: string;
  url: string;
  monitoringInterval: number;
  acceptedStatusCodes?: string;
}): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (!data.name.trim()) errors.name = 'Give this platform a name.';
  else if (data.name.trim().length > 255) errors.name = 'Name must be 255 characters or fewer.';

  const target = data.url.trim();
  if (data.checkType === 'http') {
    if (!target) errors.url = 'Enter the URL to monitor.';
    else {
      try {
        const parsed = new URL(target);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.url = 'The URL must start with http:// or https://.';
        }
      } catch {
        errors.url = 'Enter a full URL, e.g. https://example.com.';
      }
    }
    const codes = (data.acceptedStatusCodes ?? '').split(/[\s,]+/).filter(Boolean);
    if (codes.some((c) => !/^\d{3}$/.test(c) || Number(c) < 100 || Number(c) > 599)) {
      errors.acceptedStatusCodes = 'Use 3-digit HTTP codes separated by commas, e.g. 200, 204.';
    }
  } else if (data.checkType === 'tcp') {
    const match = target.match(/^(.+):(\d{1,5})$/);
    if (!target) errors.url = 'Enter a host and port.';
    else if (!match || !HOSTNAME.test(match[1].replace(/^\[|\]$/g, '')) || Number(match[2]) < 1 || Number(match[2]) > 65535) {
      errors.url = 'Use the format host:port, e.g. db.example.com:5432.';
    }
  } else {
    if (!target) errors.url = 'Enter a domain name.';
    else if (/^[a-z]+:\/\//i.test(target) || target.includes('/')) errors.url = 'Enter only the domain, e.g. example.com — no https:// or path.';
    else if (!HOSTNAME.test(target)) errors.url = 'Enter a valid domain, e.g. example.com.';
  }

  if (!data.monitoringInterval || data.monitoringInterval < 10) {
    errors.monitoringInterval = 'Checks must run at least 10 seconds apart.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};
