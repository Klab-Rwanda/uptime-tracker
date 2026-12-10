import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useIncidents } from '../hooks/useIncidents';
import { incidentsService } from '../services/logsIncidentsService';
import type { Incident } from '../types/logsIncidents.types';
import { IncidentTable } from '../components/IncidentTable';
import { IncidentFilters, type IncidentFilterValues } from '../components/IncidentFilters';
import { useAllPlatforms } from '../../platform/hooks/usePlatforms';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { Pagination, SearchInput } from '../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export const IncidentsListPage = () => {
  const { role } = useOrganization();
  const canAct = canEdit(role);
  const [params] = useSearchParams();
  const searchParam = params.get('q') ?? '';
  const [search, setSearch] = useState(searchParam);
  // The top bar search sends people here with ?q=.
  useEffect(() => setSearch(searchParam), [searchParam]);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<IncidentFilterValues>({ status: 'all', platformId: 'all', startDate: '', endDate: '' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const debouncedSearch = useDebouncedValue(search);
  const { platforms } = useAllPlatforms();

  useEffect(() => setPage(1), [debouncedSearch, filters]);

  const { incidents, total, loading, refreshing, error, reload } = useIncidents({
    search: debouncedSearch || undefined,
    status: filters.status === 'all' ? undefined : filters.status,
    platformId: filters.platformId === 'all' ? undefined : filters.platformId,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const act = async (incident: Incident, kind: 'acknowledge' | 'resolve') => {
    if (kind === 'resolve' && !window.confirm(`Mark "${incident.title}" as resolved?`)) return;
    setBusyId(incident.id);
    setNotice(null);
    try {
      if (kind === 'acknowledge') await incidentsService.acknowledgeIncident(incident.id);
      else await incidentsService.resolveIncident(incident.id);
      setNotice({ tone: 'success', text: kind === 'acknowledge' ? 'Incident acknowledged.' : 'Incident resolved.' });
      await reload();
    } catch (err) {
      setNotice({
        tone: 'error',
        text: getUserMessage(err, `We couldn't ${kind} this incident. Please try again.`),
      });
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters =
    Boolean(debouncedSearch) || filters.status !== 'all' || filters.platformId !== 'all' || Boolean(filters.startDate || filters.endDate);

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Incidents"
          description="Outages detected by your monitors. Acknowledge them to let your team know you're on it."
          actions={
            <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="dashboard-filter-row mb-5">
            <div className="dashboard-filter-search">
              <SearchInput value={search} onChange={setSearch} placeholder="Search incidents" label="Search incidents" />
            </div>
            <IncidentFilters values={filters} platforms={platforms} onChange={(next) => setFilters((p) => ({ ...p, ...next }))} />
          </div>

          {notice && (
            <div className="mb-3">
              <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
                {notice.text}
              </InlineAlert>
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading incidents…" />
          ) : error ? (
            <ErrorState title="Incidents couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : incidents.length === 0 ? (
            hasFilters ? (
              <EmptyState
                title="No incidents match your filters"
                action={
                  <button
                    type="button"
                    className={buttonClasses.secondary}
                    onClick={() => {
                      setSearch('');
                      setFilters({ status: 'all', platformId: 'all', startDate: '', endDate: '' });
                    }}
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={<CheckCircle2 size={26} className="text-green-500" />}
                title="No incidents"
                message="All clear. When a monitor goes down, an incident will be opened here automatically."
              />
            )
          ) : (
            <>
              <IncidentTable
                incidents={incidents}
                busyId={busyId}
                canAct={canAct}
                onAcknowledge={(i) => void act(i, 'acknowledge')}
                onResolve={(i) => void act(i, 'resolve')}
              />
              <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="incidents" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
