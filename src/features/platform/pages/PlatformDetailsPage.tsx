import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Pause, Pencil, Play, RefreshCw, Trash2, Zap } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { platformService } from '../services/platformService';
import { platformDetailsService } from '../services/platformDetailsService';
import { StatusBadge } from '../components/StatusBadge';
import { AvailabilityMetrics } from '../components/AvailabilityMetrics';
import { UptimeChart } from '../components/UptimeChart';
import { useUptime } from '../hooks/useUptime';
import { PERIODS } from '../utils/uptime.utils';
import type { UptimePeriod } from '../../../services/monitoringApi';
import { MonitoringHistory } from '../components/MonitoringHistory';
import { checkTypeLabel, formatDateTime, formatInterval } from '../utils/platform.utils';
import { useApiData } from '../../../hooks/useApiData';
import { useRealtimeEvent } from '../../../contexts/RealtimeContext';
import { LIVE, isAboutMonitor } from '../../../services/realtimeEvents';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { ErrorState, InlineAlert, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { monitorsApi } from '../../../services/monitoringApi';

const Detail = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</dt>
    <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{children}</dd>
  </div>
);

export const PlatformDetailsPage = () => {
  const navigate = useNavigate();
  const { platformId = '' } = useParams<{ platformId: string }>();
  const { role } = useOrganization();
  const editable = canEdit(role);

  const { platform, loading, error, reload } = usePlatform(platformId);
  const heartbeat = useApiData(() => monitorsApi.get(platformId), [platformId], {
    enabled: Boolean(platformId && (platform?.type === 'push' || platform?.type === 'sdk')),
    errorMessage: 'We could not load the heartbeat URL for this monitor.',
  });
  const checks = useApiData(() => platformDetailsService.getCheckSummary(platformId), [platformId], {
    enabled: Boolean(platformId),
    errorMessage: 'We could not load the check history for this platform.',
    liveEvents: LIVE.checks,
    liveFilter: isAboutMonitor(platformId),
  });

  // Someone deleted this platform elsewhere: leave the page instead of showing stale data.
  useRealtimeEvent(['monitor.deleted'], () => navigate('/monitor', { replace: true }), {
    filter: isAboutMonitor(platformId),
    debounceMs: 0,
  });

  const [busy, setBusy] = useState<string | null>(null);
  const [period, setPeriod] = useState<UptimePeriod>('24h');
  const uptime = useUptime(platformId, period);
  // null data (endpoint not available) falls back to stats from recent checks.
  const hasUptime = !uptime.loading && !uptime.error && uptime.data !== null;
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [heartbeatCopied, setHeartbeatCopied] = useState(false);
  const [heartbeatCopyError, setHeartbeatCopyError] = useState<string | null>(null);

  const refreshAll = async () => {
    await Promise.all([reload(), checks.reload()]);
  };

  const copyHeartbeatUrl = async () => {
    const url = heartbeat.data?.heartbeat_url;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setHeartbeatCopied(true);
      setHeartbeatCopyError(null);
    } catch {
      setHeartbeatCopyError('Copying failed. Select the URL and copy it manually.');
    }
  };

  const run = async (key: string, action: () => Promise<{ tone: 'success' | 'error' | 'info'; text: string } | void>, failure: string) => {
    setBusy(key);
    setNotice(null);
    try {
      const result = await action();
      if (result) setNotice(result);
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, failure) });
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <LoadingState label="Loading monitor…" />;

  if (error || !platform) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState
          title="Platform unavailable"
          message={error ?? 'This monitor could not be found. It may have been deleted.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <Link to="/monitor" className={buttonClasses.secondary}>
              Back to monitors
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <Link to="/monitor" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
            <ArrowLeft size={14} />
            Monitor
          </Link>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="truncate text-2xl font-bold text-gray-900 dark:text-white">{platform.name}</h1>
                <StatusBadge status={platform.status} />
              </div>
              {platform.checkType === 'http' ? (
                <a
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 block truncate text-sm text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {platform.url}
                </a>
              ) : (
                <p className="mt-1 truncate font-mono text-sm text-gray-600 dark:text-gray-300">{platform.url}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void refreshAll()} className={buttonClasses.secondary}>
                <RefreshCw size={15} />
                Refresh
              </button>
              {editable && (
                <>
                  <button
                    type="button"
                    disabled={busy !== null}
                    className={buttonClasses.secondary}
                    onClick={() =>
                      void run(
                        'test',
                        async () => {
                          const result = await platformService.testPlatform(platform.id);
                          void checks.reload();
                          return { tone: result.ok ? 'success' : 'error', text: result.message };
                        },
                        'We could not run a test check right now. Please try again.',
                      )
                    }
                  >
                    <Zap size={15} />
                    {busy === 'test' ? 'Checking…' : 'Check now'}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    className={buttonClasses.secondary}
                    onClick={() =>
                      void run(
                        'pause',
                        async () => {
                          if (platform.isActive) await platformService.pausePlatform(platform.id);
                          else await platformService.resumePlatform(platform.id);
                          await reload();
                          return { tone: 'success', text: platform.isActive ? 'Monitoring paused.' : 'Monitoring resumed.' };
                        },
                        platform.isActive ? 'We could not pause monitoring.' : 'We could not resume monitoring.',
                      )
                    }
                  >
                    {platform.isActive ? <Pause size={15} /> : <Play size={15} />}
                    {platform.isActive ? 'Pause' : 'Resume'}
                  </button>
                  <button type="button" onClick={() => navigate(`/monitor/edit/${platform.id}`)} className={buttonClasses.secondary}>
                    <Pencil size={15} />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    className={buttonClasses.danger}
                    onClick={() => {
                      if (!window.confirm(`Delete "${platform.name}"? Its check history will be removed too. This can't be undone.`)) return;
                      void run(
                        'delete',
                        async () => {
                          await platformService.deletePlatform(platform.id);
                          navigate('/monitor');
                        },
                        'We could not delete this platform. Please try again.',
                      );
                    }}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {notice && (
          <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
            {notice.text}
          </InlineAlert>
        )}

        <section className={`${cardClass} p-6`}>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Detail label="Project">
              {platform.clientId ? (
                <Link to={`/projects/${platform.clientId}`} className="text-indigo-600 hover:underline dark:text-indigo-400">
                  {platform.clientName ?? 'View project'}
                </Link>
              ) : (
                'No project'
              )}
            </Detail>
            <Detail label="Checked">{formatInterval(platform.monitoringInterval)}</Detail>
            <Detail label="Check type">{checkTypeLabel(platform.type)}</Detail>
            <Detail label="Timeout">{platform.timeoutSeconds} seconds</Detail>
            <Detail label="Retries">
              {platform.retries === 0 ? 'None' : `${platform.retries} × every ${platform.retryIntervalSeconds}s`}
            </Detail>
            {platform.checkType === 'http' && (
              <>
                <Detail label="Accepted codes">{platform.acceptedStatusCodes?.length ? platform.acceptedStatusCodes.join(', ') : '200'}</Detail>
                <Detail label="Must contain">{platform.expectedKeyword ? `“${platform.expectedKeyword}”` : '—'}</Detail>
              </>
            )}
            <Detail label="Last checked">{platform.lastChecked ? formatDateTime(platform.lastChecked) : 'Not checked yet'}</Detail>
          </dl>
        </section>

        {(platform.type === 'push' || platform.type === 'sdk') && (
          <section className={`${cardClass} p-6`}>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">SDK heartbeat URL</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Call this URL periodically from your monitored application to report a heartbeat. Keep it secret.</p>
            {heartbeat.loading ? (
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading heartbeat URL…</p>
            ) : heartbeat.error ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-red-600 dark:text-red-400">{heartbeat.error}</p>
                <button type="button" onClick={() => void heartbeat.reload()} className={buttonClasses.secondary}>Retry</button>
              </div>
            ) : heartbeat.data?.heartbeat_url ? (
              <div className="mt-3 space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <code className="min-w-0 flex-1 select-all break-all rounded-md bg-gray-50 px-3 py-2 font-mono text-sm text-gray-900 dark:bg-gray-900 dark:text-gray-100">{heartbeat.data.heartbeat_url}</code>
                  <button type="button" onClick={() => void copyHeartbeatUrl()} className={buttonClasses.secondary}>{heartbeatCopied ? <Check size={15} /> : <Copy size={15} />}{heartbeatCopied ? 'Copied' : 'Copy'}</button>
                </div>
                {heartbeatCopyError && <p className="text-sm text-red-600 dark:text-red-400">{heartbeatCopyError}</p>}
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-red-600 dark:text-red-400">The API did not return a heartbeat URL for this SDK monitor.</p>
                <button type="button" onClick={() => void heartbeat.reload()} className={buttonClasses.secondary}>Retry</button>
              </div>
            )}
          </section>
        )}

        <section className={`${cardClass} p-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{hasUptime ? 'Uptime' : 'Performance'}</h2>
            {(hasUptime || uptime.loading) && (
              <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900" role="tablist" aria-label="Uptime period">
                {PERIODS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    role="tab"
                    aria-selected={period === p.value}
                    onClick={() => setPeriod(p.value)}
                    className={`rounded-md px-3 py-1 text-sm font-medium transition ${
                      period === p.value
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {uptime.loading ? (
            <LoadingState label="Loading uptime…" />
          ) : uptime.error ? (
            <ErrorState title="Uptime unavailable" message={uptime.error} onRetry={() => void uptime.reload()} />
          ) : uptime.data ? (
            <UptimeChart uptime={uptime.data} period={period} />
          ) : checks.loading ? (
            <LoadingState label="Loading checks…" />
          ) : checks.error ? (
            <ErrorState title="Check history unavailable" message={checks.error} onRetry={() => void checks.reload()} />
          ) : checks.data ? (
            <AvailabilityMetrics metrics={checks.data.metrics} availability={checks.data.availability} />
          ) : null}
        </section>

        <section className={`${cardClass} p-6`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Recent checks</h2>
            <Link to={`/logs?platform=${platform.id}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
              View all logs
            </Link>
          </div>
          {checks.data && <MonitoringHistory history={checks.data.history} />}
        </section>
      </div>
    </div>
  );
};
