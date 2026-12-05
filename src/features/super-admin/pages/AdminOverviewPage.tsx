import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, Building2, CheckCircle2, RefreshCw, Server, Users, XCircle, type LucideIcon } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { CountUp } from '../../../components/ui/CountUp';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { ChecksChart } from '../components/ChecksChart';
import { IncidentsChart } from '../components/IncidentsChart';
import { OverviewCharts } from '../components/OverviewCharts';
import { useAdminData } from '../hooks/useAdminData';
import { formatDateTime } from '../utils/format';
import { loadEverything } from '../utils/loadEverything';

const Stat = ({ label, value, hint, to, icon: Icon }: { label: string; value: number; hint: string; to?: string; icon: LucideIcon }) => {
  const body = (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-gray-900 dark:text-white"><CountUp value={value} /></p>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
      </div>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300"><Icon size={19} strokeWidth={1.75} /></span>
    </div>
  );
  return to ? (
    <Link to={to} className={`${cardClass} block p-5 transition hover:border-indigo-300 dark:hover:border-indigo-700`}>
      {body}
    </Link>
  ) : (
    <div className={`${cardClass} p-5`}>{body}</div>
  );
};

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
  const s = stats.data;
  const h = health.data;
  // No recent checks is only a problem when there is something to check.
  const checksRunning = h !== null && (h.checks_last_5m > 0 || s?.active_monitors === 0);

  return (
    <>
      <PageHeader
        title="Platform overview"
        description="Totals across every organization."
        actions={
          <button
            type="button"
            className={buttonClasses.secondary}
            disabled={stats.loading || health.loading || records.loading}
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
        }
      />
      {stats.error ? (
        <ErrorState title="Totals unavailable" message={stats.error} onRetry={() => void stats.reload()} />
      ) : !s ? (
        <LoadingState label="Loading totals…" />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Platform totals">
          <Stat
            label="Organizations"
            value={s.organizations}
            hint={`${s.suspended_organizations} suspended · ${s.new_organizations_last_7d} new this week`}
            icon={Building2}
            to="/admin/organizations"
          />
          <Stat label="Users" value={s.users} hint={`${s.active_users} active · ${s.new_users_last_7d} new this week`} icon={Users} to="/admin/users" />
          <Stat label="Monitors" value={s.monitors} hint={`${s.active_monitors} active`} icon={Server} />
          <Stat label="Checks" value={s.checks_last_24h} hint="In the last 24 hours" icon={Activity} />
          <Stat label="Open incidents" value={s.open_incidents} hint="Across all organizations" icon={AlertCircle} />
        </section>
      )}

      <section className={`${cardClass} mt-6 p-6`}>
        <ChecksChart hasMonitors={s !== null && s.active_monitors > 0} refreshKey={refreshKey} />
      </section>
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
