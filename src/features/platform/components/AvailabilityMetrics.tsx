import type { PlatformAvailability, PlatformMetrics } from '../types/platformDetails.types';
import { formatDateTime, formatResponseTime } from '../utils/platform.utils';

const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/50">
    <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
    <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">{value}</p>
    {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
  </div>
);

/** Uptime, response-time and check statistics derived from recent checks. */
export const AvailabilityMetrics = ({
  metrics,
  availability,
}: {
  metrics: PlatformMetrics;
  availability: PlatformAvailability;
}) => {
  const sample = metrics.sampleSize > 0 ? `Last ${metrics.sampleSize} checks` : 'No completed checks yet';
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      <Stat
        label="Uptime"
        value={metrics.uptimePercentage === null ? '—' : `${metrics.uptimePercentage}%`}
        hint={sample}
      />
      <Stat label="Avg. response" value={formatResponseTime(metrics.averageResponseTime)} hint={sample} />
      <Stat label="Latest response" value={formatResponseTime(metrics.currentResponseTime)} />
      <Stat label="Successful checks" value={`${availability.successfulChecks} / ${availability.totalChecks}`} />
      <Stat label="Failed checks" value={String(availability.failedChecks)} />
      <Stat
        label="Last success"
        value={availability.lastSuccessfulCheck ? formatDateTime(availability.lastSuccessfulCheck) : '—'}
      />
    </div>
  );
};
