import { useApiData } from '../../../hooks/useApiData';
import { clientService } from '../services/clientService';

/** A single client by id. */
export const useClient = (id: string) => {
  const { data, ...rest } = useApiData(() => clientService.getClientById(id), [id], {
    enabled: Boolean(id),
    errorMessage: 'We could not load this client. Please try again.',
  });
  return { client: data, ...rest };
};
