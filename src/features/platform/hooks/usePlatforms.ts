import { useApiData } from '../../../hooks/useApiData';
import { platformService } from '../services/platformService';
import type { PlatformFilters } from '../types/platform.types';

/** Paginated, filtered platforms for the current organization. */
export const usePlatforms = (filters: PlatformFilters = {}) => {
  const { data, ...rest } = useApiData(
    () => platformService.getPlatforms(filters),
    [filters.search, filters.status, filters.clientId, filters.page, filters.limit],
    { errorMessage: 'We could not load your platforms. Please try again.' },
  );
  return {
    platforms: data?.data ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 10,
    ...rest,
  };
};

/** Every platform in the organization (for dropdowns and lookups). */
export const useAllPlatforms = () => {
  const { data, ...rest } = useApiData(() => platformService.listAll(), [], {
    errorMessage: 'We could not load your platforms.',
  });
  return { platforms: data ?? [], ...rest };
};
