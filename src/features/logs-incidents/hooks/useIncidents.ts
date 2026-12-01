import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { incidentsService } from '../services/logsIncidentsService';
import type { IncidentFilters } from '../types/logsIncidents.types';

export const useIncidents = (filters: IncidentFilters = {}) => {
  const { data, ...rest } = useApiData(
    () => incidentsService.getIncidents(filters),
    [filters.search, filters.status, filters.platformId, filters.startDate, filters.endDate, filters.page, filters.limit],
    { errorMessage: 'We could not load incidents. Please try again.', liveEvents: LIVE.incidents },
  );
  return {
    incidents: data?.data ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 10,
    ...rest,
  };
};
