import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, Settings2 } from 'lucide-react';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationTable } from '../components/NotificationTable';
import type { NotificationStatus, NotificationType } from '../types/notifications.types';
import { useAllPlatforms } from '../../platform/hooks/usePlatforms';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { Pagination, SearchInput, selectClass } from '../../../components/ui/Pagination';

const PAGE_SIZE = 20;

export const NotificationsListPage = () => {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<NotificationType | 'all'>('all');
  const [status, setStatus] = useState<NotificationStatus | 'all'>('all');
  const [platformId, setPlatformId] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search);
  const { platforms } = useAllPlatforms();

  useEffect(() => setPage(1), [debouncedSearch, type, status, platformId]);

  const { notifications, total, unread, loading, refreshing, error, reload, markAsRead, markAllAsRead } = useNotifications({
    search: debouncedSearch || undefined,
    type: type === 'all' ? undefined : type,
    status: status === 'all' ? undefined : status,
    platformId: platformId === 'all' ? undefined : platformId,
    page,
    limit: PAGE_SIZE,
  });

  const hasFilters = Boolean(debouncedSearch) || type !== 'all' || status !== 'all' || platformId !== 'all';

  const handleMarkAll = async () => {
    setActionError(null);
    try {
      await markAllAsRead();
    } catch (err) {
      setActionError(getUserMessage(err, 'We could not mark notifications as read. Please try again.'));
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Notifications"
          description="Downtime and recovery alerts for your platforms."
          actions={
            <>
              <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </button>
              <Link to="/notifications/preferences" className={buttonClasses.secondary}>
                <Settings2 size={16} />
                Alert channels
              </Link>
              {unread > 0 && (
                <button type="button" onClick={() => void handleMarkAll()} className={buttonClasses.primary}>
                  <CheckCheck size={16} />
                  Mark all as read ({unread})
                </button>
              )}
            </>
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <SearchInput value={search} onChange={setSearch} placeholder="Search notifications" label="Search notifications" />
            <select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value as NotificationType | 'all')} className={selectClass}>
              <option value="all">All types</option>
              <option value="downtime">Downtime</option>
              <option value="recovery">Recovery</option>
            </select>
            <select aria-label="Filter by read status" value={status} onChange={(e) => setStatus(e.target.value as NotificationStatus | 'all')} className={selectClass}>
              <option value="all">Read and unread</option>
              <option value="unread">Unread only</option>
              <option value="read">Read only</option>
            </select>
            <select aria-label="Filter by platform" value={platformId} onChange={(e) => setPlatformId(e.target.value)} className={selectClass}>
              <option value="all">All platforms</option>
              {platforms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {actionError && (
            <div className="mb-3">
              <InlineAlert tone="error" onDismiss={() => setActionError(null)}>
                {actionError}
              </InlineAlert>
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading notifications…" />
          ) : error ? (
            <ErrorState title="Notifications couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : notifications.length === 0 ? (
            hasFilters ? (
              <EmptyState
                title={status === 'unread' ? "You're all caught up" : 'No notifications match your filters'}
                action={
                  <button
                    type="button"
                    className={buttonClasses.secondary}
                    onClick={() => {
                      setSearch('');
                      setType('all');
                      setStatus('all');
                      setPlatformId('all');
                    }}
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={<Bell size={26} />}
                title="No notifications yet"
                message="You'll see an alert here whenever a platform goes down or recovers."
              />
            )
          ) : (
            <>
              <NotificationTable notifications={notifications} onMarkAsRead={(id) => void markAsRead(id)} />
              <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="notifications" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
