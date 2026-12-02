import type { AdminOrganization } from '../../../services/superAdminApi';

export interface WeekCount {
  /** Monday 00:00 in the viewer's time zone. */
  start: Date;
  /** Sunday, the last day of the week. */
  end: Date;
  count: number;
}

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Counts dates per calendar week (Monday to Sunday), oldest first, ending with the current week. */
export const countByWeek = (dates: string[], weeks: number, now = new Date()): WeekCount[] => {
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  // Built from calendar dates, not by adding hours, so clock changes don't shift a week.
  const starts = Array.from({ length: weeks + 1 }, (_, i) => addDays(monday, (i - weeks + 1) * 7));
  const counts = new Array<number>(weeks).fill(0);
  for (const value of dates) {
    const time = new Date(value).getTime();
    const index = starts.findIndex((start, i) => i < weeks && time >= start.getTime() && time < starts[i + 1].getTime());
    if (index >= 0) counts[index] += 1;
  }
  return counts.map((count, i) => ({ start: starts[i], end: addDays(starts[i], 6), count }));
};

/** A whole-number axis maximum that splits evenly in two, so the middle line is a whole number too. */
export const axisMax = (highest: number): number => {
  if (highest <= 2) return 2;
  const size = 10 ** Math.floor(Math.log10(highest));
  const nice = [1, 2, 4, 6, 8, 10].map((step) => step * size).find((value) => value >= highest) ?? 10 * size;
  return nice % 2 === 0 ? nice : nice + 1;
};

export type OrganizationMetric = 'monitors' | 'open_incidents';

/** Highest first. Organizations at zero are left out. */
export const topOrganizations = (organizations: AdminOrganization[], metric: OrganizationMetric, count = 10) =>
  organizations
    .filter((org) => org[metric] > 0)
    .sort((a, b) => b[metric] - a[metric] || a.name.localeCompare(b.name))
    .slice(0, count);
