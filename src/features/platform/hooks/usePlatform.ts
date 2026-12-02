import { useApiData } from '../../../hooks/useApiData';
import { platformService } from '../services/platformService';

/** A single platform by id. */
export const usePlatform = (id: string) => {
  const { data, ...rest } = useApiData(() => platformService.getPlatformById(id), [id], {
    enabled: Boolean(id),
    errorMessage: 'We could not load this platform. Please try again.',
  });
  return { platform: data, ...rest };
};
