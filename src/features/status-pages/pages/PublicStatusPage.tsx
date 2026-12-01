import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, Wrench, XCircle } from 'lucide-react';
import { statusPagesApi, type ApiPublicStatusPage } from '../../../services/monitoringApi';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';

const REFRESH_MS = 60_000;

const OVERALL: Record<string, { label: string; className: string; Icon: typeof CheckCircle2 }> = {
  operational: { label: 'All systems operational', className: 'bg-green-600', Icon: CheckCircle2 },
  degraded: { label: 'Some systems are degraded', className: 'bg-amber-500', Icon: AlertTriangle },
  partial_outage: { label: 'Partial outage', className: 'bg-amber-500', Icon: AlertTriangle },
  major_outage: { label: 'Major outage', className: 'bg-red-600', Icon: XCircle },
  maintenance: { label: 'Scheduled maintenance in progress', className: 'bg-blue-600', Icon: Wrench },
};

const COMPONENT: Record<string, { label: string; dot: string; text: string }> = {
  up: { label: 'Operational', dot: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
  operational: { label: 'Operational', dot: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
  down: { label: 'Outage', dot: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
  major_outage: { label: 'Outage', dot: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
  partial_outage: { label: 'Partial outage', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400' },
  degraded: { label: 'Degraded', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400' },
  maintenance: { label: 'Maintenance', dot: 'bg-blue-500', text: 'text-blue-700 dark:text-blue-400' },
  paused: { label: 'Not monitored', dot: 'bg-gray-400', text: 'text-gray-500 dark:text-gray-400' },
  pending: { label: 'Checking…', dot: 'bg-gray-400', text: 'text-gray-500 dark:text-gray-400' },
};

const componentStyle = (status: string) => COMPONENT[status] ?? COMPONENT.pending;

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const formatDuration = (seconds: number) => {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
};

/** Public, sign-in-free status page at /status/:slug. */
export const PublicStatusPage = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [page, setPage] = useState<ApiPublicStatusPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await statusPagesApi.getPublic(slug);
      setPage(data);
      setError(null);
      document.title = data.title;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setError(getUserMessage(err, 'This status page could not be loaded right now.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</div>
    </div>
  );

  if (loading) {
    return shell(
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
        <RefreshCw size={16} className="animate-spin" />
        Loading status…
      </div>,
    );
  }

  if (notFound) {
    return shell(
      <div className="py-24 text-center">
        <h1 className="text-xl font-semibold">Status page not found</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Check the address and try again.</p>
      </div>,
    );
  }

  if (!page) {
    return shell(
      <div className="py-24 text-center">
        <h1 className="text-xl font-semibold">Status unavailable</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void load();
          }}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Try again
        </button>
      </div>,
    );
  }

  const overall = OVERALL[page.overall_status] ?? OVERALL.degraded;
  const OverallIcon = overall.Icon;

  return shell(
    <>
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">{page.title}</h1>
        <ThemeToggle />
      </header>

      <div className={`flex items-center gap-3 rounded-xl px-5 py-4 text-white shadow-sm ${overall.className}`} role="status">
        <OverallIcon size={22} />
        <p className="text-lg font-semibold">{overall.label}</p>
      </div>

      {error && (
        <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
          Showing the last known status. {error}
        </p>
      )}

      {page.active_incidents.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Active incidents</h2>
          <ul className="space-y-3">
            {page.active_incidents.map((incident, i) => (
              <li key={i} className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                <p className="font-medium text-red-900 dark:text-red-200">{incident.title}</p>
                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {incident.status === 'acknowledged' ? 'Our team is investigating' : 'Investigating'} · since {formatTime(incident.started_at)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {page.maintenance.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Scheduled maintenance</h2>
          <ul className="space-y-3">
            {page.maintenance.map((m, i) => (
              <li key={i} className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
                <p className="font-medium text-blue-900 dark:text-blue-200">{m.name}</p>
                <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                  {m.status === 'active' ? 'In progress' : 'Planned'} · {formatTime(m.starts_at)} – {formatTime(m.ends_at)}
                </p>
                {m.monitors.length > 0 && (
                  <p className="mt-1 text-xs text-blue-700/80 dark:text-blue-300/80">Affects: {m.monitors.join(', ')}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 space-y-4">
        {page.groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
            No services have been added to this page yet.
          </p>
        ) : (
          page.groups.map((group) => {
            const groupStyle = componentStyle(group.status);
            return (
              <div key={group.name} className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3 dark:border-gray-700">
                  <h3 className="font-semibold">{group.name}</h3>
                  <span className={`text-sm font-medium ${groupStyle.text}`}>{groupStyle.label}</span>
                </div>
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {group.monitors.map((monitor) => {
                    const style = componentStyle(monitor.status);
                    return (
                      <li key={monitor.name} className="flex items-center justify-between px-5 py-3 text-sm">
                        <span>{monitor.name}</span>
                        <span className={`inline-flex items-center gap-2 font-medium ${style.text}`}>
                          <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                          {style.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Past incidents</h2>
        {page.incident_history.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No incidents reported recently.</p>
        ) : (
          <ul className="space-y-2">
            {page.incident_history.map((incident, i) => (
              <li key={i} className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800">
                <p className="font-medium">{incident.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <Clock size={12} />
                  {formatTime(incident.started_at)} · resolved after {formatDuration(incident.duration_seconds)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="mt-12 border-t border-gray-200 pt-4 text-xs text-gray-400 dark:border-gray-700">
        Updated {formatTime(page.generated_at)} · refreshes every minute
      </footer>
    </>,
  );
};
