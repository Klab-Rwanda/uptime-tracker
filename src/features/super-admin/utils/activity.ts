import type { ChecksPoint, IncidentsPoint } from '../../../services/superAdminApi';

/**
 * Finds out whether checks look stopped. The newest hour has only just begun,
 * so it takes an empty hour before it as well.
 * Returns null when checks are running, or the end of the last hour that had any.
 */
export const findStoppedSince = (points: ChecksPoint[]): { since: string | null } | null => {
  if (points.length < 2 || points.slice(-2).some((point) => point.checks > 0)) return null;
  const last = [...points].reverse().find((point) => point.checks > 0);
  return { since: last?.end ?? null };
};

/** 3 of 100,000 is "less than 0.1%", never a reassuring "0%". */
export const formatShare = (part: number, whole: number): string => {
  if (whole === 0 || part === 0) return '0%';
  const percent = (part / whole) * 100;
  if (percent < 0.1) return 'less than 0.1%';
  if (percent > 99.9 && part < whole) return 'more than 99.9%';
  return `${Math.round(percent * 10) / 10}%`;
};

const hour: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
const date: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };

/** Hours are shown in the viewer's own time zone. */
export const hourLabels = (point: ChecksPoint, period: string) => {
  const start = new Date(point.start);
  const end = new Date(point.end);
  return {
    label: `${start.toLocaleDateString(undefined, date)}, ${start.toLocaleTimeString(undefined, hour)} – ${end.toLocaleTimeString(undefined, hour)}`,
    tick: period === '24h' ? start.toLocaleTimeString(undefined, hour) : start.toLocaleDateString(undefined, date),
  };
};

/** Days are counted in UTC by the API, so they must be named in UTC too. */
export const dayLabels = (point: IncidentsPoint) => {
  const start = new Date(point.start);
  return {
    label: start.toLocaleDateString(undefined, { ...date, weekday: 'short', timeZone: 'UTC' }),
    tick: start.toLocaleDateString(undefined, { ...date, timeZone: 'UTC' }),
  };
};
