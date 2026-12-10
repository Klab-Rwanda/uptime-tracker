import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import type { ChecksPoint, IncidentsPoint, PlatformStats, SystemHealth } from '../../../services/superAdminApi';
import { CountUp } from '../../../components/ui/CountUp';
import { cardClass } from '../../../components/ui/styles';
import { failureRates, formatDuration, type OpenIncident } from '../utils/overview';
import { Sparkline } from './Sparkline';

const Tag = ({ tone, children }: { tone: 'red' | 'green' | 'gray'; children: ReactNode }) => (
  <span
    className={`inline-flex items-center gap-1 text-xs font-semibold ${
      tone === 'red' ? 'text-red-600 dark:text-red-400' : tone === 'green' ? 'text-green-700 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'
    }`}
  >
    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone === 'red' ? 'bg-red-500' : tone === 'green' ? 'bg-green-500' : 'bg-gray-400'}`} />
    {children}
  </span>
);

const Kpi = ({ label, tag, value, hint, trend, trendClass, to }: {
  label: string;
  tag?: ReactNode;
  value: ReactNode;
  hint: ReactNode;
  trend?: number[];
  trendClass?: string;
  to?: string;
}) => {
  const body = (
    <>
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2">
        <p className="whitespace-nowrap text-[28px] font-bold leading-9 tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
        {tag}
      </div>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
      {trend && <Sparkline values={trend} className={`mt-3 ${trendClass ?? 'text-indigo-500'}`} />}
    </>
  );
  const className = `${cardClass} admin-kpi flex flex-col p-5`;
  return to ? <Link to={to} className={`${className} transition hover:border-indigo-300 dark:hover:border-indigo-700`}>{body}</Link> : <div className={className}>{body}</div>;
};

const percent = (value: number) => `${Math.round(value * 10) / 10}%`;

/** Alert banner and the five headline numbers at the top of the overview. */
export const OverviewKpis = ({ stats, health, day, week, incidents, openIncidents }: {
  stats: PlatformStats;
  health: SystemHealth | null;
  day: ChecksPoint[] | null;
  week: ChecksPoint[] | null;
  incidents: IncidentsPoint[] | null;
  openIncidents: OpenIncident[] | null;
}) => {
  const now = Date.now();
  const rates = day ? failureRates(day, week, now) : { current: null, previous: null };
  const change = rates.current !== null && rates.previous !== null ? rates.current - rates.previous : null;
  const oldest = openIncidents?.[0];
  const failing = health?.overdue_monitors ?? null;
  const allActive = stats.monitors > 0 && stats.active_monitors === stats.monitors;

  return (
    <>
      {stats.open_incidents > 0 && (
        <div role="status" className="admin-attention mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/30">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-red-600 shadow-sm dark:bg-red-900/40 dark:text-red-300">
              <AlertTriangle size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-red-900 dark:text-red-200">
                {stats.open_incidents.toLocaleString()} open {stats.open_incidents === 1 ? 'incident needs' : 'incidents need'} attention
              </p>
              {rates.current !== null && (
                <p className="mt-0.5 text-sm text-red-800/80 dark:text-red-300/80">
                  {percent(rates.current)} of checks failed in the last 24 hours
                  {change !== null && change > 0.5 ? `, ${Math.round(change * 10) / 10} points more than the day before.` : '.'}
                </p>
              )}
            </div>
          </div>
          <a href="#open-incidents" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2">
            View incidents
          </a>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5" aria-label="Platform totals">
        <Kpi
          label="Open incidents"
          tag={stats.open_incidents > 0 ? <Tag tone="red">Urgent</Tag> : <Tag tone="green">All clear</Tag>}
          value={<span className={stats.open_incidents > 0 ? 'text-red-600 dark:text-red-400' : ''}><CountUp value={stats.open_incidents} /></span>}
          hint={oldest ? `Oldest open ${formatDuration(now - new Date(oldest.startedAt).getTime())}` : 'Across all organizations'}
          trend={incidents?.map((point) => point.opened)}
          trendClass="text-red-500"
        />
        <Kpi
          label="Failure rate · 24h"
          value={rates.current === null ? '—' : <span className={rates.current >= 5 ? 'text-red-600 dark:text-red-400' : ''}>{percent(rates.current)}</span>}
          hint={
            change === null ? 'Share of checks that failed' : (
              <span className={change > 0 ? 'font-medium text-red-600 dark:text-red-400' : 'font-medium text-green-700 dark:text-green-400'}>
                {change > 0 ? '▲' : '▼'} {Math.round(Math.abs(change) * 10) / 10} pts vs the day before
              </span>
            )
          }
          trend={day?.map((point) => (point.checks ? (point.failed / point.checks) * 100 : 0))}
          trendClass="text-red-500"
        />
        <Kpi
          label="Checks · 24h"
          value={<CountUp value={stats.checks_last_24h} />}
          hint={`≈ ${Math.round(stats.checks_last_24h / 24).toLocaleString()} per hour`}
          trend={day?.map((point) => point.checks)}
        />
        <Kpi
          label="Monitors"
          tag={allActive ? <Tag tone="green">All active</Tag> : stats.monitors > 0 ? <Tag tone="gray">{(stats.monitors - stats.active_monitors).toLocaleString()} paused</Tag> : undefined}
          value={<><CountUp value={stats.active_monitors} /><span className="text-lg font-semibold text-gray-400"> / {stats.monitors.toLocaleString()}</span></>}
          hint={failing === null ? 'Active of all monitors' : failing === 0 ? 'None overdue' : `${failing.toLocaleString()} overdue`}
        />
        <Kpi
          label="Organizations · Users"
          value={<><CountUp value={stats.organizations} /><span className="text-lg font-semibold text-gray-400"> · {stats.users.toLocaleString()}</span></>}
          hint={
            <span className="font-medium text-green-700 dark:text-green-400">
              ▲ {stats.new_organizations_last_7d.toLocaleString()} new orgs, {stats.new_users_last_7d.toLocaleString()} new users this week
            </span>
          }
          to="/admin/organizations"
        />
      </section>
    </>
  );
};
