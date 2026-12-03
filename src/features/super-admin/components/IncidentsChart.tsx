import { useState } from 'react';
import { superAdminApi, type IncidentsPeriod } from '../../../services/superAdminApi';
import { ErrorState, LoadingState } from '../../../components/ui/Feedback';
import { useAdminData } from '../hooks/useAdminData';
import { dayLabels } from '../utils/activity';
import { ActivityChart } from './ActivityChart';

const PERIODS: { value: IncidentsPeriod; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];
// Amber and indigo rather than red and green, which many people can't tell apart.
const SERIES = [
  { label: 'Opened', color: 'bg-amber-600' },
  { label: 'Resolved', color: 'bg-indigo-600 dark:bg-indigo-400' },
];

export const IncidentsChart = ({ refreshKey }: { refreshKey: number }) => {
  const [period, setPeriod] = useState<IncidentsPeriod>('30d');
  const { data, loading, error, reload } = useAdminData(
    () => superAdminApi.incidentsChart(period),
    [period, refreshKey],
    'We could not load the incidents chart. Please try again.',
  );

  if (error) return <ErrorState title="Incidents chart unavailable" message={error} onRetry={() => void reload()} />;
  if (!data) return <LoadingState label="Loading incidents…" />;

  const opened = data.points.reduce((sum, point) => sum + point.opened, 0);
  const resolved = data.points.reduce((sum, point) => sum + point.resolved, 0);

  return (
    <ActivityChart
      title="Incidents per day"
      summary={`${opened.toLocaleString()} opened, ${resolved.toLocaleString()} resolved. Days are in UTC.`}
      series={SERIES}
      columnNoun="Day"
      columns={data.points.map((point) => ({ key: point.start, ...dayLabels(point), values: [point.opened, point.resolved] }))}
      periods={PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      busy={loading}
    />
  );
};
