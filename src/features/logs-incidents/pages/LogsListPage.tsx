import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, RefreshCw } from 'lucide-react';
import { useLogs } from '../hooks/useLogs';
import { LogTable } from '../components/LogTable';
import { LogFilters, type LogFilterValues } from '../components/LogFilters';
import { useAllPlatforms } from '../../platform/hooks/usePlatforms';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { Pagination, SearchInput } from '../../../components/ui/Pagination';

const PAGE_SIZE = 25;

export const LogsListPage = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<LogFilterValues>({
    level: 'all',
    platformId: params.get('platform') ?? 'all',
    startDate: '',
    endDate: '',
  });
  const debouncedSearch = useDebouncedValue(search);
  const { platforms } = useAllPlatforms();

  useEffect(() => setPage(1), [debouncedSearch, filters]);

  const { logs, total, loading, refreshing, error, reload } = useLogs({
    search: debouncedSearch || undefined,
    level: filters.level === 'all' ? undefined : filters.level,
    platformId: filters.platformId === 'all' ? undefined : filters.platformId,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const updateFilters = (next: Partial<LogFilterValues>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    if (next.platformId !== undefined) {
      const nextParams = new URLSearchParams(params);
      if (next.platformId === 'all') nextParams.delete('platform');
      else nextParams.set('platform', next.platformId);
      setParams(nextParams, { replace: true });
    }
  };

  const hasFilters =
    Boolean(debouncedSearch) || filters.level !== 'all' || filters.platformId !== 'all' || Boolean(filters.startDate || filters.endDate);

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Check logs"
          description={
            filters.platformId === 'all' && platforms.length > 25
              ? 'Recent check results from your first 25 platforms. Pick a platform to see its full history.'
              : 'Every scheduled check and its result, newest first.'
          }
          actions={
            <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 space-y-3">
            <div className="w-full sm:max-w-sm">
              <SearchInput value={search} onChange={setSearch} placeholder="Search messages or platforms" label="Search logs" />
            </div>
            <LogFilters values={filters} platforms={platforms} onChange={updateFilters} />
          </div>

          {loading ? (
            <LoadingState label="Loading check logs…" />
          ) : error ? (
            <ErrorState title="Logs couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : logs.length === 0 ? (
            hasFilters ? (
              <EmptyState
                title="No checks match your filters"
                action={
                  <button
                    type="button"
                    className={buttonClasses.secondary}
                    onClick={() => {
                      setSearch('');
                      updateFilters({ level: 'all', platformId: 'all', startDate: '', endDate: '' });
                    }}
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={<Activity size={26} />}
                title="No checks recorded yet"
                message="Once your platforms are checked, each result will be listed here."
              />
            )
          ) : (
            <>
              <LogTable logs={logs} />
              <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="checks" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
