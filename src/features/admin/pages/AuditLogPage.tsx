import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import { auditLogsApi, type ApiAuditLog } from '../../../services/monitoringApi';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';

const ACTION_FILTERS = [
  { value: '', label: 'All activity' },
  { value: 'monitor.created', label: 'Platform created' },
  { value: 'monitor.updated', label: 'Platform updated' },
  { value: 'monitor.deleted', label: 'Platform deleted' },
  { value: 'incident.acknowledged', label: 'Incident acknowledged' },
  { value: 'incident.resolved', label: 'Incident resolved' },
  { value: 'status_page.created', label: 'Status page created' },
  { value: 'status_page.deleted', label: 'Status page deleted' },
  { value: 'api_key.created', label: 'API key created' },
  { value: 'api_key.revoked', label: 'API key revoked' },
  { value: 'member.removed', label: 'Member removed' },
];

const NOUNS: Record<string, string> = {
  monitor: 'platform',
  project: 'client',
  incident: 'incident',
  status_page: 'status page',
  maintenance_window: 'maintenance window',
  notification_channel: 'alert channel',
  api_key: 'API key',
  organization: 'organization',
  member: 'member',
  invitation: 'invitation',
};

/** "status_page.deleted" → "deleted a status page". */
const describe = (entry: ApiAuditLog) => {
  const [resource, verb = 'changed'] = entry.action.split('.');
  const noun = NOUNS[resource] ?? resource.replace(/_/g, ' ');
  const name = ['name', 'title', 'email', 'slug'].map((k) => entry.details?.[k]).find((v) => typeof v === 'string');
  return `${verb.replace(/_/g, ' ')} ${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}${name ? ` “${name}”` : ''}`;
};

const formatTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const AuditLogPage = () => {
  const [action, setAction] = useState('');
  const [entries, setEntries] = useState<ApiAuditLog[]>([]);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const first = useApiData(() => auditLogsApi.list(requireOrganizationId(), { action: action || undefined }), [action], {
    errorMessage: 'We could not load the activity log. Please try again.',
  });

  useEffect(() => {
    if (!first.data) return;
    setEntries(first.data.data);
    setNextBefore(first.data.next_before);
  }, [first.data]);

  const loadMore = async () => {
    if (!nextBefore) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await auditLogsApi.list(requireOrganizationId(), { action: action || undefined, before: nextBefore });
      setEntries((prev) => [...prev, ...page.data]);
      setNextBefore(page.next_before);
    } catch (err) {
      setMoreError(getUserMessage(err, 'We could not load more activity. Please try again.'));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <PageHeader
          title="Activity log"
          description="A record of changes made in this organization, and who made them."
          actions={
            <select aria-label="Filter activity" value={action} onChange={(e) => setAction(e.target.value)} className={selectClass}>
              {ACTION_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          }
        />

        <section className={`${cardClass} p-6`}>
          {first.loading ? (
            <LoadingState label="Loading activity…" />
          ) : first.error ? (
            <ErrorState title="Activity couldn't be loaded" message={first.error} onRetry={() => void first.reload()} />
          ) : entries.length === 0 ? (
            <EmptyState icon={<History size={24} />} title={action ? 'No matching activity' : 'No activity yet'} />
          ) : (
            <>
              <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                    <p className="flex-1 text-sm text-gray-900 dark:text-gray-100">
                      <span className="font-medium">
                        {entry.actor.email ?? (entry.actor.api_key_id ? 'An API key' : 'The system')}
                      </span>{' '}
                      {describe(entry)}
                    </p>
                    <time className="shrink-0 text-xs text-gray-500 dark:text-gray-400" dateTime={entry.created_at}>
                      {formatTime(entry.created_at)}
                    </time>
                  </li>
                ))}
              </ul>
              {moreError && (
                <div className="mt-3">
                  <InlineAlert tone="error">{moreError}</InlineAlert>
                </div>
              )}
              {nextBefore && (
                <div className="mt-4 flex justify-center">
                  <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className={buttonClasses.secondary}>
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
