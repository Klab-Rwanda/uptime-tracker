import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { ChecksChart } from '../components/ChecksChart';
import { IncidentsChart } from '../components/IncidentsChart';
import { OverviewCharts } from '../components/OverviewCharts';
import { OverviewKpis } from '../components/OverviewKpis';
import { Breadcrumb } from '../components/AdminUi';
import { OpenIncidentsPanel, OrganizationsAtRisk } from '../components/AttentionPanels';
import { useAdminData } from '../hooks/useAdminData';
import { formatDateTime } from '../utils/format';
import { loadEverything } from '../utils/loadEverything';
import { formatAgo, loadAttention } from '../utils/overview';

const HealthRow = ({ label, value, ok }: { label: string; value: string; ok: boolean }) => (
  <li className="flex items-center justify-between gap-4 py-3 text-sm">
    <span className="text-gray-600 dark:text-gray-300">{label}</span>
    <span className="flex items-center gap-2 font-medium text-gray-900 dark:text-white">
      {value}
      {ok ? (
        <CheckCircle2 size={16} className="text-green-600 dark:text-green-400" aria-label="Healthy" />
      ) : (
        <XCircle size={16} className="text-red-600 dark:text-red-400" aria-label="Needs attention" />
      )}
    </span>
  </li>
);

const isOk = (value: string) => ['ok', 'healthy', 'up'].includes(value.toLowerCase());

export const AdminOverviewPage = () => {
  const stats = useAdminData(() => superAdminApi.stats(), [], 'We could not load the platform totals. Please try again.');
  const health = useAdminData(() => superAdminApi.health(), [], 'We could not load system health. Please try again.');
  const records = useAdminData(loadEverything, [], 'We could not load the charts. Please try again.');
  const [refreshKey, setRefreshKey] = useState(0);
  const day = useAdminData(() => superAdminApi.checksChart('24h'), [refreshKey], 'We could not load recent checks.');
  const week = useAdminData(() => superAdminApi.checksChart('7d'), [refreshKey], 'We could not load last week’s checks.');
  const incidentDays = useAdminData(() => superAdminApi.incidentsChart('7d'), [refreshKey], 'We could not load recent incidents.');
  const organizations = records.data?.organizations.items;
  const attention = useAdminData(
    () => (organizations ? loadAttention(organizations) : Promise.resolve(null)),
    [organizations],
    'We could not load open incidents. Please try again.',
  );
  // "Updated 2 min ago": when the totals last arrived, kept fresh by a once-a-minute tick.
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (stats.data) setUpdatedAt(Date.now()); }, [stats.data]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const busy = stats.loading || health.loading || records.loading;
  const s = stats.data;
  const h = health.data;
  // No recent checks is only a problem when there is something to check.
  const checksRunning = h !== null && (h.checks_last_5m > 0 || s?.active_monitors === 0);

  return (
    <>
      <Breadcrumb current="Overview" />
      <PageHeader
        title="Platform overview"
        description="Totals across every organization."
        actions={
          <div className="flex items-center gap-3">
          {updatedAt !== null && (
            <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${busy ? 'animate-pulse bg-amber-400' : 'bg-green-500'}`} />
              {busy ? 'Updating…' : `Updated ${formatAgo(updatedAt, Math.max(now, updatedAt))}`}
            </span>
          )}
          <button
            type="button"
            className={buttonClasses.secondary}
            disabled={busy}
            onClick={() => {
              void stats.reload();
              void health.reload();
              void records.reload();
              setRefreshKey((key) => key + 1);
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          </div>
        }
      />
      {stats.error ? (
        <ErrorState title="Totals unavailable" message={stats.error} onRetry={() => void stats.reload()} />
      ) : !s ? (
        <LoadingState label="Loading totals…" />
      ) : (
        <OverviewKpis
          stats={s}
          health={h}
          day={day.data?.points ?? null}
          week={week.data?.points ?? null}
          incidents={incidentDays.data?.points ?? null}
          openIncidents={attention.data?.incidents ?? null}
        />
      )}

      <section className={`${cardClass} mt-6 p-6`}>
        <ChecksChart hasMonitors={s !== null && s.active_monitors > 0} refreshKey={refreshKey} />
      </section>
      <div className="mt-6">
        {records.error ? null : attention.error ? (
          <ErrorState title="Open incidents unavailable" message={attention.error} onRetry={() => void attention.reload()} />
        ) : !attention.data ? (
          <LoadingState label="Looking for open incidents…" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <OpenIncidentsPanel incidents={attention.data.incidents} partial={attention.data.partial} />
            <OrganizationsAtRisk organizations={attention.data.health} />
          </div>
        )}
      </div>

      <section className={`${cardClass} mt-6 p-6`}>
        <IncidentsChart refreshKey={refreshKey} />
      </section>

      <div className="mt-6">
        {records.error ? (
          <ErrorState title="Charts unavailable" message={records.error} onRetry={() => void records.reload()} />
        ) : !records.data ? (
          <LoadingState label="Loading charts…" />
        ) : (
          <OverviewCharts data={records.data} />
        )}
      </div>

      <section className={`${cardClass} mt-6 p-6`}>
        <h2 className="mb-2 text-base font-semibold text-gray-900 dark:text-white">System health</h2>
        {health.error ? (
          <ErrorState title="Health unavailable" message={health.error} onRetry={() => void health.reload()} />
        ) : !h ? (
          <LoadingState label="Checking the system…" />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            <HealthRow label="Database" value={h.database} ok={isOk(h.database)} />
            <HealthRow label="Queue (Redis)" value={h.redis} ok={isOk(h.redis)} />
            <HealthRow label="Last check ran" value={formatDateTime(h.last_check_at)} ok={checksRunning} />
            <HealthRow label="Checks in the last 5 minutes" value={h.checks_last_5m.toLocaleString()} ok={checksRunning} />
            <HealthRow label="Overdue monitors" value={h.overdue_monitors.toLocaleString()} ok={h.overdue_monitors === 0} />
            <HealthRow label="Failed alerts in the last 24 hours" value={h.failed_alerts_last_24h.toLocaleString()} ok={h.failed_alerts_last_24h === 0} />
          </ul>
        )}
      </section>
    </>
  );
};
