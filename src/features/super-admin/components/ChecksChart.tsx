import { useState } from 'react';
import { superAdminApi, type ChecksPeriod } from '../../../services/superAdminApi';
import { ErrorState, InlineAlert, LoadingState } from '../../../components/ui/Feedback';
import { useAdminData } from '../hooks/useAdminData';
import { findStoppedSince, formatShare, hourLabels } from '../utils/activity';
import { formatDateTime } from '../utils/format';
import { ActivityChart } from './ActivityChart';

const PERIODS: { value: ChecksPeriod; label: string }[] = [
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
];
const SERIES = [
  { label: 'Failed', color: 'bg-[#dc3c3d]' },
  { label: 'Passed', color: 'bg-indigo-600 dark:bg-indigo-400' },
];

/** `hasMonitors` is false when nothing is being monitored, so no checks is normal. */
export const ChecksChart = ({ hasMonitors, refreshKey }: { hasMonitors: boolean; refreshKey: number }) => {
  const [period, setPeriod] = useState<ChecksPeriod>('24h');
  const { data, loading, error, reload } = useAdminData(
    () => superAdminApi.checksChart(period),
    [period, refreshKey],
    'We could not load the checks chart. Please try again.',
  );

  if (error) return <ErrorState title="Checks chart unavailable" message={error} onRetry={() => void reload()} />;
  if (!data) return <LoadingState label="Loading checks…" />;

  const checks = data.points.reduce((sum, point) => sum + point.checks, 0);
  const failed = data.points.reduce((sum, point) => sum + point.failed, 0);
  const stopped = hasMonitors ? findStoppedSince(data.points) : null;

  return (
    <ActivityChart
      title="Checks per hour"
      summary={`${checks.toLocaleString()} checks, ${formatShare(failed, checks)} failed. Times are in your time zone.`}
      series={SERIES}
      stacked
      columnNoun="Hour"
      // data.period, not period: the labels must match the points while a new period loads.
      columns={data.points.map((point) => ({
        key: point.start,
        ...hourLabels(point, data.period),
        values: [point.failed, Math.max(0, point.checks - point.failed)],
      }))}
      periods={PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      busy={loading}
    >
      {stopped && (
        <div className="mt-4">
          <InlineAlert tone="error">
            <strong className="font-semibold">Monitoring may have stopped.</strong>{' '}
            {stopped.since ? `No checks have run since about ${formatDateTime(stopped.since)}.` : 'No checks have run in this period.'} Outages won't be
            detected until the backend workers are running again.
          </InlineAlert>
        </div>
      )}
    </ActivityChart>
  );
};
