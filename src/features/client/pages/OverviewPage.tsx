import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, PauseCircle, Plus, RefreshCw, Server, ShieldCheck, WifiOff } from 'lucide-react';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { uptimeApi, type UptimeBucket, type UptimeTotals } from '../../../services/monitoringApi';
import { dashboardService } from '../services/dashboardService';
import { ErrorState, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses } from '../../../components/ui/styles';
import { incidentStatusLabel } from '../../logs-incidents/utils/logsIncidents.utils';

type Health = 'online' | 'offline' | 'pending' | 'paused' | 'maintenance';

const HEALTH: Record<Health, { label: string; dot: string; bar: string; text: string }> = {
  online: { label: 'Up', dot: 'bg-green-500', bar: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
  offline: { label: 'Down', dot: 'bg-red-500', bar: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
  maintenance: { label: 'Maintenance', dot: 'bg-blue-500', bar: 'bg-blue-500', text: 'text-blue-600 dark:text-blue-400' },
  paused: { label: 'Paused', dot: 'bg-yellow-400', bar: 'bg-yellow-400', text: 'text-yellow-700 dark:text-yellow-400' },
  pending: { label: 'Pending', dot: 'bg-gray-400', bar: 'bg-gray-300 dark:bg-gray-600', text: 'text-gray-600 dark:text-gray-300' },
};
const HEALTH_ORDER: Health[] = ['online', 'offline', 'maintenance', 'paused', 'pending'];
const PILL: Record<Health, string> = {
  online: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  offline: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  maintenance: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  paused: 'bg-yellow-50 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  pending: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
};
const TABLE_ROWS = 6;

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

/** "2h 14m", "45m", "3d 2h". */
const since = (iso: string, now = Date.now()) => {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

const percent = (value: number) => `${Math.round(value * 10) / 10}%`;
const card = 'rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800';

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
/** Uptime and response time over 24 hours: totals per monitor, and hourly buckets for the monitors in the table. */
const loadUptime = async (organizationId: string, monitorIds: string[]) => {
  const [totals, buckets] = await Promise.all([
    uptimeApi.forOrganization(organizationId, '24h').catch(() => new Map<string, UptimeTotals>()),
    Promise.all(monitorIds.map((id) => uptimeApi.forMonitor(id, '24h').then((u) => [id, u.buckets] as const).catch(() => [id, [] as UptimeBucket[]] as const))),
  ]);
  return { totals, buckets: new Map(buckets) };
};

/** One square per hour: green when every check passed, amber when some failed, red when most did. */
const bucketTone = (bucket: UptimeBucket) => {
  if (bucket.uptime_percent === null || bucket.checks === 0) return 'bg-gray-200 dark:bg-gray-700';
  if (bucket.uptime_percent >= 99.9) return 'bg-green-500';
  if (bucket.uptime_percent >= 50) return 'bg-amber-400';
  return 'bg-red-500';
};

const Sparkline = ({ values, className = '' }: { values: number[]; className?: string }) => {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 120},${26 - ((v - min) / span) * 22}`).join(' ');
  return (
    <svg viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true" className={`h-7 w-full ${className}`}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

/** Average response time per hour across the monitors shown, as an area chart. */
const ResponseChart = ({ series }: { series: { start: string; ms: number | null }[] }) => {
  const known = series.filter((p): p is { start: string; ms: number } => p.ms !== null);
  if (known.length < 2) {
    return <p className="flex h-44 items-center justify-center text-sm text-gray-500 dark:text-gray-400">Response times appear after a few hours of checks.</p>;
  }
  const max = Math.max(...known.map((p) => p.ms)) * 1.15;
  const w = 400;
  const h = 150;
  const x = (i: number) => (i / (series.length - 1)) * w;
  const y = (ms: number) => h - (ms / max) * h;
  const path = series.map((p, i) => (p.ms === null ? null : `${x(i)},${y(p.ms)}`)).filter(Boolean).join(' L');
  const firstIndex = series.findIndex((p) => p.ms !== null);
  const lastIndex = series.length - 1 - [...series].reverse().findIndex((p) => p.ms !== null);
  const average = Math.round(known.reduce((sum, p) => sum + p.ms, 0) / known.length);
  const tick = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-44 w-full text-indigo-600 dark:text-indigo-400" role="img" aria-label={`Average response time over the last 24 hours: ${average} ms`}>
        {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} className="stroke-gray-100 dark:stroke-gray-700" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
        <path d={`M${x(firstIndex)},${h} L${path} L${x(lastIndex)},${h} Z`} className="fill-indigo-500/15" />
        <path d={`M${path}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs tabular-nums text-gray-500 dark:text-gray-400">
        <span>{tick(series[0].start)}</span>
        <span>{tick(series[Math.floor(series.length / 2)].start)}</span>
        <span>Now</span>
      </figcaption>
    </figure>
  );
};

export const OverviewPage = () => {
  const { organization, organizationId } = useOrganization();
  const { data, loading, refreshing, error, reload } = useApiData(() => dashboardService.getDashboard(10), [], {
    errorMessage: 'We could not load your dashboard. Please try again.',
    liveEvents: LIVE.everything,
    liveDebounceMs: 2000,
  });

  const tableMonitors = useMemo(() => data?.monitors.slice(0, TABLE_ROWS) ?? [], [data]);
  const idsKey = tableMonitors.map((m) => m.id).join(',');
  const uptime = useApiData(() => loadUptime(organizationId ?? '', idsKey ? idsKey.split(',') : []), [idsKey], {
    enabled: !!data && !!organizationId,
    errorMessage: 'We could not load uptime.',
    liveEvents: LIVE.checks,
    liveDebounceMs: 30_000,
  });

  const counts = useMemo<Record<Health, number>>(() => {
    const result: Record<Health, number> = { online: 0, offline: 0, pending: 0, paused: 0, maintenance: 0 };
    data?.monitors.forEach((m) => {
      result[toHealth(m.status, m.is_active)] += 1;
    });
    return result;
  }, [data]);

  const monitorNames = useMemo(() => new Map(data?.monitors.map((m) => [m.id, m.name]) ?? []), [data]);

  // Totals over 24h across all monitors, weighted by how many checks each ran.
  const day = useMemo(() => {
    const totals = [...(uptime.data?.totals.values() ?? [])];
    const checks = totals.reduce((s, t) => s + t.checks, 0);
    const down = totals.reduce((s, t) => s + t.down, 0);
    const timed = totals.filter((t) => t.avg_response_time_ms !== null && t.checks > 0);
    const timedChecks = timed.reduce((s, t) => s + t.checks, 0);
    return {
      uptime: checks > 0 ? ((checks - down) / checks) * 100 : null,
      avgMs: timedChecks > 0 ? Math.round(timed.reduce((s, t) => s + (t.avg_response_time_ms ?? 0) * t.checks, 0) / timedChecks) : null,
    };
  }, [uptime.data]);

  // Hourly series: average response time and uptime across the monitors in the table.
  const hourly = useMemo(() => {
    const lists = [...(uptime.data?.buckets.values() ?? [])].filter((b) => b.length > 0);
    if (lists.length === 0) return [];
    const length = Math.max(...lists.map((b) => b.length));
    return Array.from({ length }, (_, i) => {
      const at = lists.map((b) => b[i]).filter(Boolean);
      const timed = at.filter((b) => b.avg_response_time_ms !== null && b.checks > 0);
      const checks = at.reduce((s, b) => s + b.checks, 0);
      return {
        start: at[0]?.start ?? '',
        ms: timed.length ? Math.round(timed.reduce((s, b) => s + (b.avg_response_time_ms ?? 0) * b.checks, 0) / timed.reduce((s, b) => s + b.checks, 0)) : null,
        uptime: checks ? ((checks - at.reduce((s, b) => s + b.down, 0)) / checks) * 100 : null,
      };
    });
  }, [uptime.data]);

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
  const newestOpen = [...openIncidents].sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())[0];
  // The banner names a monitor that is down right now, with its open incident when there is one.
  const downMonitor = data.monitors.find((m) => toHealth(m.status, m.is_active) === 'offline');
  const downIncident = downMonitor ? openIncidents.find((i) => i.monitor_id === downMonitor.id) : undefined;
  const newMonitorLink = data.total_projects === 0 ? '/projects/add' : '/monitor/add';

  return (
    <div className="px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Overview</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Live health of {organization?.name ? <span className="font-medium text-gray-700 dark:text-gray-300">{organization.name}</span> : 'your'} monitors and recent incidents.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link to={newMonitorLink} className={buttonClasses.primary}>
              <Plus size={16} />
              {data.total_projects === 0 ? 'Create project first' : 'New monitor'}
            </Link>
          </div>
        </section>

        {error && <ErrorState title="Showing the last loaded data" message={error} onRetry={() => void reload()} />}

        {downMonitor && (
          <div role="status" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/30">
            <p className="flex items-start gap-3 text-sm text-red-900 dark:text-red-200">
              <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
              <span>
                <strong className="font-semibold">{downMonitor.name} is down</strong>
                {downIncident && <> · failing for {since(downIncident.started_at)} · {downIncident.title}</>}
                {counts.offline > 1 && <> · and {counts.offline - 1} more down</>}
              </span>
            </p>
            <Link
              to={downIncident ? `/incidents/${downIncident.id}` : `/monitor/${downMonitor.id}`}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              {downIncident ? 'View incident' : 'View monitor'}
            </Link>
          </div>
        )}

        <section aria-label="Health summary" className="grid gap-4 md:grid-cols-3">
          <div className={`${card} p-5`}>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Monitor status</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-[28px] font-bold leading-9 tabular-nums text-gray-900 dark:text-white">{total}</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                monitor{total === 1 ? '' : 's'} · {data.total_projects} project{data.total_projects === 1 ? '' : 's'}
              </span>
            </p>
            <div
              className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700"
              role="img"
              aria-label={HEALTH_ORDER.map((h) => `${counts[h]} ${HEALTH[h].label.toLowerCase()}`).join(', ')}
            >
              {total > 0 && HEALTH_ORDER.map((h) => (counts[h] > 0 ? <span key={h} className={HEALTH[h].bar} style={{ width: `${(counts[h] / total) * 100}%` }} /> : null))}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
              {HEALTH_ORDER.map((h) => (
                <span key={h}><span className={`font-semibold ${HEALTH[h].text}`}>{counts[h]}</span> {HEALTH[h].label.toLowerCase()}</span>
              ))}
            </p>
          </div>

          <Link to="/incidents" className={`${card} p-5 transition hover:border-indigo-300 dark:hover:border-indigo-700`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Open incidents</p>
              {openIncidents.length > 0 ? (
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-400">Critical</span>
              ) : (
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">All clear</span>
              )}
            </div>
            <p className={`mt-2 text-[28px] font-bold leading-9 tabular-nums ${openIncidents.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>{openIncidents.length}</p>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              {newestOpen
                ? `Started ${since(newestOpen.started_at)} ago on ${monitorNames.get(newestOpen.monitor_id) ?? 'a removed monitor'}`
                : 'Among the most recent incidents'}
            </p>
          </Link>

          <div className={`${card} p-5`}>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Uptime · last 24h</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className={`text-[28px] font-bold leading-9 tabular-nums ${day.uptime !== null && day.uptime < 99 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
                {day.uptime === null ? '—' : percent(day.uptime)}
              </span>
              {day.avgMs !== null && <span className="text-sm text-gray-500 dark:text-gray-400">avg {day.avgMs} ms</span>}
            </p>
            {hourly.some((p) => p.uptime !== null) ? (
              <Sparkline values={hourly.map((p) => p.uptime ?? 100)} className="mt-3 text-indigo-500" />
            ) : (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{uptime.loading ? 'Loading uptime…' : 'Uptime appears after the first checks.'}</p>
            )}
          </div>
        </section>

        <section aria-label="Platform health summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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


        <section className={card} aria-labelledby="monitors-heading">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <h2 id="monitors-heading" className="text-base font-semibold text-gray-900 dark:text-white">Monitors</h2>
            <Link to="/monitor" className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">See all</Link>
          </div>
          {total === 0 ? (
            <div className="m-5 rounded-xl border border-dashed border-gray-300 px-5 py-9 text-center dark:border-gray-600 sm:m-6">
              <Server size={25} className="mx-auto text-gray-400" />
              <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">No monitors yet</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Create a project first, then choose a URL, DNS or TCP monitor.</p>
              <Link to={newMonitorLink} className={`${buttonClasses.primary} mt-4`}>
                <Plus size={16} />
                {data.total_projects === 0 ? 'Create project first' : 'Start monitoring'}
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto px-5 pb-5 sm:px-6">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-gray-50 text-xs font-medium text-gray-500 dark:bg-gray-900/50 dark:text-gray-400">
                  <tr>
                    <th scope="col" className="rounded-l-lg px-3 py-2.5 font-medium">Monitor</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Response</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Uptime 24h</th>
                    <th scope="col" className="rounded-r-lg px-3 py-2.5 font-medium">Last 24 hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {tableMonitors.map((monitor) => {
                    const health = toHealth(monitor.status, monitor.is_active);
                    const totals = uptime.data?.totals.get(monitor.id);
                    const buckets = uptime.data?.buckets.get(monitor.id) ?? [];
                    return (
                      <tr key={monitor.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-3 py-3">
                          <Link to={`/monitor/${monitor.id}`} className="font-semibold text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400">{monitor.name}</Link>
                          <span className="block max-w-[260px] truncate text-xs text-gray-500 dark:text-gray-400" title={`${monitor.target} · last checked ${formatTime(monitor.last_checked_at)}`}>
                            {monitor.type.toUpperCase()} · {monitor.target}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[health]}`}>
                            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${HEALTH[health].dot}`} />
                            {HEALTH[health].label}
                          </span>
                          <span className="mt-1 block whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">{monitor.last_checked_at ? `Checked ${formatTime(monitor.last_checked_at)}` : 'Not checked yet'}</span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums text-gray-700 dark:text-gray-300">
                          {health === 'offline' || totals?.avg_response_time_ms == null ? '—' : `${Math.round(totals.avg_response_time_ms)} ms`}
                        </td>
                        <td className={`whitespace-nowrap px-3 py-3 font-semibold tabular-nums ${totals?.uptime_percent != null && totals.uptime_percent < 99 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}>
                          {totals?.uptime_percent == null ? <span className="font-normal text-gray-400">—</span> : percent(totals.uptime_percent)}
                        </td>
                        <td className="px-3 py-3">
                          {buckets.length > 0 ? (
                            <span className="flex gap-[3px]" role="img" aria-label={`Hourly uptime for ${monitor.name}`}>
                              {buckets.map((b) => (
                                <span
                                  key={b.start}
                                  title={`${new Date(b.start).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}: ${b.uptime_percent === null ? 'no checks' : percent(b.uptime_percent)}`}
                                  className={`h-5 w-2 shrink-0 rounded-sm ${bucketTone(b)}`}
                                />
                              ))}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">{uptime.loading ? 'Loading…' : 'No checks yet'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {total > TABLE_ROWS && <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">Showing {TABLE_ROWS} of {total} monitors.</p>}
            </div>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className={`${card} p-5 sm:p-6`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Recent incidents</h2>
              <Link to="/incidents" className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">View all</Link>
            </div>
            {data.recent_incidents.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <CheckCircle2 size={26} className="mx-auto text-green-500" />
                <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">No incidents recorded</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">When a monitor goes down, the incident will appear here.</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {data.recent_incidents.slice(0, 5).map((incident) => {
                  const open = incident.status !== 'resolved';
                  return (
                    <li key={incident.id}>
                      <Link
                        to={`/incidents/${incident.id}`}
                        className={`flex items-start gap-3 rounded-xl px-4 py-3 transition ${open ? 'bg-red-50 hover:bg-red-100/70 dark:bg-red-900/30' : 'bg-gray-50 hover:bg-gray-100 dark:bg-gray-900/50 dark:hover:bg-gray-700/40'}`}
                      >
                        <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${open ? 'bg-red-500' : 'bg-green-500'}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {monitorNames.get(incident.monitor_id) ?? 'Removed monitor'} · {incident.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                            {open ? `Started ${since(incident.started_at)} ago · ${formatTime(incident.started_at)}` : formatTime(incident.started_at)}
                          </span>
                        </span>
                        <span className={`shrink-0 text-xs font-semibold ${open ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}>
                          {open ? (incident.status === 'acknowledged' ? 'Acknowledged' : 'Ongoing') : incidentStatusLabel(incident.status)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className={`${card} p-5 sm:p-6`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Response time</h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">ms · last 24h</span>
            </div>
            <div className="mt-4">
              {uptime.loading && !uptime.data ? <LoadingState label="Loading response times…" /> : <ResponseChart series={hourly.map(({ start, ms }) => ({ start, ms }))} />}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default OverviewPage;
