import type { UptimeBucket, UptimePeriod } from '../../../services/monitoringApi';

/**
 * Uptime health levels. Colors are the fixed status palette (good / warning /
 * serious / critical); "none" means the bucket had no counted checks. Every
 * level ships with a label so color never carries meaning alone.
 */
export type UptimeLevel = 'good' | 'warning' | 'serious' | 'critical' | 'none';

export const UPTIME_LEVELS: Record<UptimeLevel, { label: string; range: string; fill: string; text: string }> = {
  good: { label: 'Healthy', range: '99.9% or more', fill: 'bg-[#0aac23]', text: 'text-[#006c10] dark:text-[#53c556]' },
  warning: { label: 'Minor issues', range: '99% to 99.9%', fill: 'bg-[#fbb315]', text: 'text-amber-700 dark:text-amber-400' },
  serious: { label: 'Degraded', range: '95% to 99%', fill: 'bg-[#f18a59]', text: 'text-orange-700 dark:text-orange-400' },
  critical: { label: 'Major outage', range: 'below 95%', fill: 'bg-[#dc3c3d]', text: 'text-red-700 dark:text-red-400' },
  none: { label: 'No data', range: 'no checks', fill: 'bg-[#e7e7e7] dark:bg-[#303030]', text: 'text-gray-500 dark:text-gray-400' },
};

export const uptimeLevel = (percent: number | null, checks = 1): UptimeLevel => {
  if (percent === null || checks === 0) return 'none';
  if (percent >= 99.9) return 'good';
  if (percent >= 99) return 'warning';
  if (percent >= 95) return 'serious';
  return 'critical';
};

/** 99.861 → "99.86%"; 100 → "100%"; null → "—". Never rounds a dip up to 100%. */
export const formatUptime = (percent: number | null): string => {
  if (percent === null) return '—';
  if (percent >= 100) return '100%';
  const floored = Math.floor(percent * 100) / 100;
  return `${floored.toFixed(2).replace(/\.?0+$/, '')}%`;
};

export const PERIODS: { value: UptimePeriod; label: string; bucketNoun: string }[] = [
  { value: '24h', label: '24 hours', bucketNoun: 'hour' },
  { value: '7d', label: '7 days', bucketNoun: 'day' },
  { value: '30d', label: '30 days', bucketNoun: 'day' },
];

/** Bucket label in the viewer's time zone: "14:00–15:00" for hours, "Mon, Dec 1" for days. */
export const bucketLabel = (bucket: UptimeBucket, period: UptimePeriod): string => {
  const start = new Date(bucket.start);
  if (period === '24h') {
    const end = new Date(bucket.end);
    const t = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    return `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${t(start)}–${t(end)}`;
  }
  return start.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
};
