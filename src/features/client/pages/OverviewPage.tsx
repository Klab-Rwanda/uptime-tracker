import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  PauseCircle,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { dashboardService } from '../services/dashboardService';
import { ErrorState, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses } from '../../../components/ui/styles';
import { incidentStatusColor, incidentStatusLabel } from '../../logs-incidents/utils/logsIncidents.utils';
import { statusColor, statusLabel } from '../../platform/utils/platform.utils';

type Health = 'online' | 'offline' | 'pending' | 'paused' | 'maintenance';

const HEALTH: Record<Health, { label: string; dot: string; bar: string }> = {
  online: { label: 'Online', dot: 'bg-green-500', bar: 'bg-green-500' },
  offline: { label: 'Offline', dot: 'bg-red-500', bar: 'bg-red-500' },
  maintenance: { label: 'Maintenance', dot: 'bg-blue-500', bar: 'bg-blue-500' },
  paused: { label: 'Paused', dot: 'bg-yellow-400', bar: 'bg-yellow-400' },
  pending: { label: 'Pending', dot: 'bg-gray-400', bar: 'bg-gray-300 dark:bg-gray-600' },
};
const HEALTH_ORDER: Health[] = ['online', 'offline', 'maintenance', 'paused', 'pending'];

const toHealth = (status: string, isActive: boolean): Health => {
  if (!isActive || status === 'paused') return 'paused';
  if (status === 'up') return 'online';
  if (status === 'down') return 'offline';
  if (status === 'maintenance') return 'maintenance';
  return 'pending';
};

const formatTime = (value: string | null | undefined) => {
  if (!value) return 'Not checked yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

const MetricCard = ({
  label,
  value,
  description,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number | string;
  description: string;
  icon: typeof Server;
  accent: string;
}) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">{value}</p>
      </div>
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
        <Icon size={19} />
      </span>
    </div>
    <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{description}</p>
  </div>
);

export const OverviewPage = () => {
  const { organization } = useOrganization();
  const { data, loading, refreshing, error, reload } = useApiData(() => dashboardService.getDashboard(10), [], {
    errorMessage: 'We could not load your dashboard. Please try again.',
    liveEvents: LIVE.everything,
    liveDebounceMs: 2000,
  });

  const counts = useMemo<Record<Health, number>>(() => {
    const result: Record<Health, number> = { online: 0, offline: 0, pending: 0, paused: 0, maintenance: 0 };
    data?.monitors.forEach((m) => {
      result[toHealth(m.status, m.is_active)] += 1;
    });
    return result;
  }, [data]);

  const monitorNames = useMemo(() => new Map(data?.monitors.map((m) => [m.id, m.name]) ?? []), [data]);

  if (loading) return <LoadingState label="Loading dashboard…" />;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState title="Dashboard unavailable" message={error} onRetry={() => void reload()} />
      </div>
    );
  }
  if (!data) return null;

  const total = data.monitors.length;
  const active = total - counts.paused;
  const availability = active > 0 ? Math.round((counts.online / active) * 1000) / 10 : null;
  const openIncidents = data.recent_incidents.filter((i) => i.status !== 'resolved');

  return (
    <div className="px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Monitoring overview</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              {organization?.name}
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              A live snapshot of your monitor health and recent incidents.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link to={data.total_projects === 0 ? '/projects/add' : '/monitor'} className={buttonClasses.primary}>
              <Plus size={16} />
              {data.total_projects === 0 ? 'Create project first' : 'Start monitoring'}
            </Link>
          </div>
        </section>

        {error && <ErrorState title="Showing the last loaded data" message={error} onRetry={() => void reload()} />}

        <section aria-label="Platform health summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label="Monitors"
            value={total}
            description={`Across ${data.total_projects} project${data.total_projects === 1 ? '' : 's'}`}
            icon={Server}
            accent="bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300"
          />
          <MetricCard
            label="Online"
            value={counts.online}
            description="Responding normally"
            icon={CheckCircle2}
            accent="bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <MetricCard
            label="Offline"
            value={counts.offline}
            description="Failing their latest check"
            icon={WifiOff}
            accent="bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"
          />
          <MetricCard
            label="Paused"
            value={counts.paused}
            description="Not currently being checked"
            icon={PauseCircle}
            accent="bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
          />
          <MetricCard
            label="Open incidents"
            value={openIncidents.length}
            description="Among the most recent incidents"
            icon={AlertCircle}
            accent="bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400"
          />
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Monitor availability</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Current status across {total} monitors</p>

            {total === 0 ? (
              <div className="mt-7 rounded-xl border border-dashed border-gray-300 px-5 py-9 text-center dark:border-gray-600">
                <Server size={25} className="mx-auto text-gray-400" />
                <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">No monitors yet</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Create a project first, then choose a URL, DNS or TCP monitor.
                </p>
                <Link to={data.total_projects === 0 ? '/projects/add' : '/monitor'} className={`${buttonClasses.primary} mt-4`}>
                  <Plus size={16} />
                  {data.total_projects === 0 ? 'Create project first' : 'Start monitoring'}
                </Link>
              </div>
            ) : (
              <>
                <div
                  className="mt-7 flex h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700"
                  role="img"
                  aria-label={HEALTH_ORDER.map((h) => `${counts[h]} ${HEALTH[h].label.toLowerCase()}`).join(', ')}
                >
                  {HEALTH_ORDER.map((h) =>
                    counts[h] > 0 ? (
                      <div key={h} className={HEALTH[h].bar} style={{ width: `${(counts[h] / total) * 100}%` }} />
                    ) : null,
                  )}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {HEALTH_ORDER.map((h) => (
                    <div key={h} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900/60">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${HEALTH[h].dot}`} />
                        <span className="text-sm text-gray-600 dark:text-gray-300">{HEALTH[h].label}</span>
                      </div>
                      <p className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">{counts[h]}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Availability right now</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Share of active platforms that are online</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300">
                <ShieldCheck size={19} />
              </span>
            </div>
            <div className="mt-6 flex items-center gap-5">
              <div
                className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
                style={{
                  background:
                    availability === null
                      ? undefined
                      : `conic-gradient(rgb(34 197 94) ${availability * 3.6}deg, rgb(229 231 235) 0deg)`,
                }}
                role="img"
                aria-label={availability === null ? 'No active platforms' : `${availability}% of active platforms online`}
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-xl font-semibold text-gray-900 dark:bg-gray-800 dark:text-white">
                  {availability === null ? '—' : `${availability}%`}
                </div>
              </div>
              <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                {availability === null
                  ? 'Add or resume a platform to see live availability.'
                  : `${counts.online} of ${active} active platform${active === 1 ? ' is' : 's are'} responding normally.`}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Recent incidents</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Latest outages across your platforms</p>
              </div>
              <Link to="/incidents" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                View all
              </Link>
            </div>
            {data.recent_incidents.length === 0 ? (
              <div className="px-5 py-10 text-center sm:px-6">
                <CheckCircle2 size={26} className="mx-auto text-green-500" />
                <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">No incidents recorded</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  When a platform goes down, the incident will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                {data.recent_incidents.slice(0, 5).map((incident) => {
                  const open = incident.status !== 'resolved';
                  return (
                    <li key={incident.id}>
                      <Link
                        to={`/incidents/${incident.id}`}
                        className="flex items-start gap-3 px-5 py-4 transition hover:bg-gray-50 dark:hover:bg-gray-700/40 sm:px-6"
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            open
                              ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                          }`}
                        >
                          {open ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-gray-900 dark:text-white">{incident.title}</span>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${incidentStatusColor(incident.status)}`}>
                              {incidentStatusLabel(incident.status)}
                            </span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                            <span>{monitorNames.get(incident.monitor_id) ?? 'Removed platform'}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock3 size={12} />
                              {formatTime(incident.started_at)}
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Monitors</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Latest known status</p>
              </div>
              <Link to="/monitor" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                View all
              </Link>
            </div>
            {data.monitors.length === 0 ? (
              <div className="px-5 py-10 text-center sm:px-6">
                <Server size={26} className="mx-auto text-gray-400" />
                <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">Nothing to monitor yet</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                {data.monitors.slice(0, 6).map((monitor) => {
                  const health = toHealth(monitor.status, monitor.is_active);
                  return (
                    <li key={monitor.id}>
                      <Link
                        to={`/monitor/${monitor.id}`}
                        className="flex items-center gap-3 px-5 py-4 transition hover:bg-gray-50 dark:hover:bg-gray-700/40 sm:px-6"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {health === 'online' ? <Wifi size={17} /> : health === 'offline' ? <WifiOff size={17} /> : <Server size={17} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-gray-900 dark:text-white">{monitor.name}</span>
                          <span className="mt-1 block truncate text-xs text-gray-500 dark:text-gray-400">
                            {monitor.target} · {formatTime(monitor.last_checked_at)}
                          </span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(health)}`}>
                          {statusLabel(health)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default OverviewPage;
