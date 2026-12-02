import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { clientService } from '../services/clientService';
import type { ClientFilters } from '../types/client.types';

/** Paginated, searchable clients for the current organization. */
export const useClients = (filters: ClientFilters = {}) => {
  const { data, ...rest } = useApiData(
    () => clientService.getClients(filters),
    [filters.search, filters.page, filters.limit],
    { errorMessage: 'We could not load your clients. Please try again.', liveEvents: LIVE.monitors, liveDebounceMs: 3000 },
  );
  return {
    clients: data?.data ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 10,
    ...rest,
  };
};

/** Every client in the organization (for dropdowns). */
export const useAllClients = () => {
  const { data, ...rest } = useApiData(() => clientService.listAll(), [], {
    errorMessage: 'We could not load your clients.',
  });
  return { clients: data ?? [], ...rest };
};
