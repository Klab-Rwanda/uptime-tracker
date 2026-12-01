import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { clientService } from '../services/clientService';

/** A single client by id. */
export const useClient = (id: string) => {
  const { data, ...rest } = useApiData(() => clientService.getClientById(id), [id], {
    enabled: Boolean(id),
    errorMessage: 'We could not load this client. Please try again.',
    liveEvents: LIVE.monitors,
    liveDebounceMs: 3000,
  });
  return { client: data, ...rest };
};
