import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { logsService } from '../services/logsIncidentsService';
import type { LogFilters } from '../types/logsIncidents.types';

export const useLogs = (filters: LogFilters = {}) => {
  const { data, ...rest } = useApiData(
    () => logsService.getLogs(filters),
    [filters.search, filters.level, filters.platformId, filters.startDate, filters.endDate, filters.page, filters.limit],
    { errorMessage: 'We could not load check logs. Please try again.', liveEvents: LIVE.checks, liveDebounceMs: 5000 },
  );
  return {
    logs: data?.data ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 20,
    ...rest,
  };
};
