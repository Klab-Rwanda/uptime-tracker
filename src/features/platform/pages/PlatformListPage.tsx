import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, Server } from 'lucide-react';
import { usePlatforms } from '../hooks/usePlatforms';
import { useOrganizationUptime } from '../hooks/useUptime';
import { platformService } from '../services/platformService';
import type { Platform, PlatformStatus } from '../types/platform.types';
import { PlatformTable } from '../components/PlatformTable';
import { PlatformFilter } from '../components/PlatformFilter';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { Pagination, SearchInput } from '../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export const PlatformListPage = () => {
  const navigate = useNavigate();
  const { role } = useOrganization();
  const editable = canEdit(role);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PlatformStatus | 'all'>('all');
  const [clientId, setClientId] = useState<string | 'all'>('all');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => setPage(1), [debouncedSearch, status, clientId]);

  const { platforms, total, loading, refreshing, error, reload } = usePlatforms({
    search: debouncedSearch || undefined,
    status: status === 'all' ? undefined : status,
    clientId: clientId === 'all' ? undefined : clientId,
    page,
    limit: PAGE_SIZE,
  });

  // Hidden (null) until the backend provides organization-wide uptime.
  const { uptime } = useOrganizationUptime('24h');

  const hasFilters = Boolean(debouncedSearch) || status !== 'all' || clientId !== 'all';

  const runAction = async (platform: Platform, action: () => Promise<unknown>, success: string, failure: string) => {
    setBusyId(platform.id);
    setActionError(null);
    setActionSuccess(null);
    try {
      await action();
      setActionSuccess(success);
      await reload();
    } catch (err) {
      setActionError(getUserMessage(err, failure));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (platform: Platform) => {
    if (!window.confirm(`Delete "${platform.name}"? Its check history will be removed too. This can't be undone.`)) return;
    void runAction(
      platform,
      () => platformService.deletePlatform(platform.id),
      `"${platform.name}" was deleted.`,
      `We couldn't delete "${platform.name}". Please try again.`,
    );
  };

  const handleTogglePause = (platform: Platform) =>
    void runAction(
      platform,
      () => (platform.isActive ? platformService.pausePlatform(platform.id) : platformService.resumePlatform(platform.id)),
      platform.isActive ? `Monitoring paused for "${platform.name}".` : `Monitoring resumed for "${platform.name}".`,
      platform.isActive ? `We couldn't pause "${platform.name}".` : `We couldn't resume "${platform.name}".`,
    );

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Platforms"
          description="Websites and APIs being monitored for this organization."
          actions={
            <>
              <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </button>
              {editable && (
                <Link to="/platforms/add" className={buttonClasses.primary}>
                  <Plus size={16} />
                  Add platform
                </Link>
              )}
            </>
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="w-full lg:max-w-sm">
              <SearchInput value={search} onChange={setSearch} placeholder="Search by name or URL" label="Search platforms" />
            </div>
            <PlatformFilter status={status} clientId={clientId} onStatusChange={setStatus} onClientChange={setClientId} />
          </div>

          <div className="space-y-3">
            {actionError && <InlineAlert tone="error" onDismiss={() => setActionError(null)}>{actionError}</InlineAlert>}
            {actionSuccess && <InlineAlert tone="success" onDismiss={() => setActionSuccess(null)}>{actionSuccess}</InlineAlert>}
          </div>

          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading platforms…" />
            ) : error ? (
              <ErrorState title="Platforms couldn't be loaded" message={error} onRetry={() => void reload()} />
            ) : platforms.length === 0 ? (
              hasFilters ? (
                <EmptyState
                  title="No platforms match your filters"
                  action={
                    <button
                      type="button"
                      className={buttonClasses.secondary}
                      onClick={() => {
                        setSearch('');
                        setStatus('all');
                        setClientId('all');
                      }}
                    >
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Server size={26} />}
                  title="No platforms yet"
                  message="Add a website or API and we'll start checking it right away."
                  action={
                    editable ? (
                      <Link to="/platforms/add" className={buttonClasses.primary}>
                        <Plus size={16} />
                        Add platform
                      </Link>
                    ) : undefined
                  }
                />
              )
            ) : (
              <>
                <PlatformTable
                  platforms={platforms}
                  busyId={busyId}
                  canEdit={editable}
                  uptime={uptime}
                  onEdit={(id) => navigate(`/platforms/edit/${id}`)}
                  onDelete={handleDelete}
                  onTogglePause={handleTogglePause}
                />
                <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="platforms" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
