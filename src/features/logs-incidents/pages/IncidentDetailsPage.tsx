import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, MessageSquare, RefreshCw } from 'lucide-react';
import { useIncident } from '../hooks/useIncident';
import { formatDateTime, formatDuration, timelineEventLabel } from '../utils/logsIncidents.utils';
import { IncidentStatusBadge } from '../components/IncidentStatusBadge';
import { LogTable } from '../components/LogTable';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/50">
    <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{value}</p>
  </div>
);

export const IncidentDetailsPage = () => {
  const { incidentId = '' } = useParams<{ incidentId: string }>();
  const { role } = useOrganization();
  const canAct = canEdit(role);
  const { incident, relatedLogs, loading, refreshing, error, reload, acknowledge, resolve, addNote } = useIncident(incidentId);

  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [note, setNote] = useState('');

  if (loading) return <LoadingState label="Loading incident…" />;

  if (error && !incident) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState
          title="Incident unavailable"
          message={error}
          onRetry={() => void reload()}
          action={
            <Link to="/incidents" className={buttonClasses.secondary}>
              Back to incidents
            </Link>
          }
        />
      </div>
    );
  }
  if (!incident) return null;

  const run = async (key: string, action: () => Promise<void>, success: string, failure: string) => {
    setBusy(key);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: 'success', text: success });
      return true;
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, failure) });
      return false;
    } finally {
      setBusy(null);
    }
  };

  const handleNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    const ok = await run('note', () => addNote(note), 'Note added.', 'We could not add your note. Please try again.');
    if (ok) setNote('');
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link to="/incidents" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
            <ArrowLeft size={14} />
            Incidents
          </Link>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{incident.title}</h1>
                <IncidentStatusBadge status={incident.status} />
              </div>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {incident.platformId ? (
                  <>Affected monitor: <Link to={`/monitor/${incident.platformId}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">{incident.platformName ?? 'View monitor'}</Link></>
                ) : incident.projectId ? 'Project incident' : 'Organization incident'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
                <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </button>
              {canAct && incident.status === 'open' && (
                <button
                  type="button"
                  disabled={busy !== null}
                  className={buttonClasses.secondary}
                  onClick={() =>
                    void run('ack', acknowledge, 'Incident acknowledged.', 'We could not acknowledge this incident. Please try again.')
                  }
                >
                  <Eye size={15} />
                  {busy === 'ack' ? 'Acknowledging…' : 'Acknowledge'}
                </button>
              )}
              {canAct && incident.status !== 'resolved' && (
                <button
                  type="button"
                  disabled={busy !== null}
                  className={buttonClasses.primary}
                  onClick={() => {
                    if (!window.confirm('Mark this incident as resolved?')) return;
                    void run('resolve', resolve, 'Incident resolved.', 'We could not resolve this incident. Please try again.');
                  }}
                >
                  <CheckCircle2 size={15} />
                  {busy === 'resolve' ? 'Resolving…' : 'Mark resolved'}
                </button>
              )}
            </div>
          </div>
        </div>

        {notice && (
          <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
            {notice.text}
          </InlineAlert>
        )}
        {error && <InlineAlert tone="error">{error}</InlineAlert>}

        <section className={`${cardClass} space-y-5 p-6`}>
          {incident.cause && (
            <div>
              <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Cause</h2>
              <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{incident.cause}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Started" value={formatDateTime(incident.startTime)} />
            <Stat label="Acknowledged" value={incident.acknowledgedTime ? formatDateTime(incident.acknowledgedTime) : '—'} />
            <Stat label="Resolved" value={incident.recoveryTime ? formatDateTime(incident.recoveryTime) : 'Ongoing'} />
            <Stat label="Duration" value={formatDuration(incident.duration)} />
          </div>
        </section>

        <section className={`${cardClass} p-6`}>
          <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-white">Timeline</h2>
          {incident.timeline.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No activity recorded yet.</p>
          ) : (
            <ol className="relative space-y-4 border-l border-gray-200 pl-5 dark:border-gray-700">
              {incident.timeline.map((event) => (
                <li key={event.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-gray-800" />
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{timelineEventLabel(event.type)}</p>
                  {event.message && <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{event.message}</p>}
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{formatDateTime(event.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}

          {canAct && (
            <form onSubmit={handleNote} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <label htmlFor="incident-note" className="sr-only">
                Add a note
              </label>
              <input
                id="incident-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note for your team, e.g. what you've tried"
                className={`${inputClass} flex-1`}
                maxLength={2000}
              />
              <button type="submit" disabled={busy !== null || !note.trim()} className={buttonClasses.secondary}>
                <MessageSquare size={15} />
                {busy === 'note' ? 'Adding…' : 'Add note'}
              </button>
            </form>
          )}
        </section>

        <section className={`${cardClass} p-6`}>
          <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-white">Checks around this incident</h2>
          {relatedLogs.length === 0 ? (
            <EmptyState title="No checks found for this period" />
          ) : (
            <LogTable logs={relatedLogs} showPlatform={false} />
          )}
        </section>
      </div>
    </div>
  );
};
