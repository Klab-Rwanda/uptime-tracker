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

export const validatePlatformForm = (data: {
  name: string;
  url: string;
  type?: 'http' | 'https' | 'dns' | 'tcp';
  tcpPort?: number;
  monitoringInterval: number;
}): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (!data.name.trim()) errors.name = 'Give this platform a name.';
  else if (data.name.trim().length > 255) errors.name = 'Name must be 255 characters or fewer.';

  const target = data.url.trim();
  const type = data.type ?? 'http';
  if (!target) {
    errors.url = type === 'http' || type === 'https' ? 'Enter the full address to monitor.' : 'Enter a hostname to monitor.';
  } else if (type === 'http' || type === 'https') {
    try {
      const parsed = new URL(target);
      if (parsed.protocol !== `${type}:`) errors.url = `Enter a full ${type.toUpperCase()} address.`;
    } catch {
      errors.url = `Enter a full ${type.toUpperCase()} address, e.g. ${type}://example.com.`;
    }
  } else if (type === 'dns' || type === 'tcp') {
    const hostname = type === 'tcp' ? target : target;
    if (!/^(?=.{1,253}$)(?!-)[a-zA-Z0-9.-]+(?<!-)\.?$/.test(hostname) || hostname.includes('..')) {
      errors.url = 'Enter a valid hostname, such as example.com.';
    }
    if (type === 'tcp' && (!Number.isInteger(data.tcpPort) || (data.tcpPort ?? 0) < 1 || (data.tcpPort ?? 0) > 65535)) {
      errors.tcpPort = 'Enter a port from 1 to 65535.';
    }
  }

  if (!data.monitoringInterval || data.monitoringInterval < 10) {
    errors.monitoringInterval = 'Checks must run at least 10 seconds apart.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};
