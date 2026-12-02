import { useApiData } from '../../../hooks/useApiData';
import { useRealtimeEvent } from '../../../contexts/RealtimeContext';
import { LIVE } from '../../../services/realtimeEvents';
import { applyCheckEvent, platformService } from '../services/platformService';
import type { PlatformFilters } from '../types/platform.types';

/** Paginated, filtered platforms for the current organization, kept live. */
export const usePlatforms = (filters: PlatformFilters = {}) => {
  const { data, setData, reload, ...rest } = useApiData(
    () => platformService.getPlatforms(filters),
    [filters.search, filters.status, filters.clientId, filters.page, filters.limit],
    {
      errorMessage: 'We could not load your platforms. Please try again.',
      // Added, edited or deleted platforms change the list itself.
      liveEvents: LIVE.monitorConfig,
      // With a status filter, a check can move a platform in or out of the list.
      ...(filters.status ? { liveEvents: LIVE.monitors } : {}),
    },
  );

  // Without a status filter, update the checked row in place: no refetch needed.
  useRealtimeEvent(
    LIVE.checks,
    (event) => {
      const monitorId = event.data?.monitor_id;
      if (typeof monitorId !== 'string' || !event.data) return;
      setData((prev) =>
        prev
          ? { ...prev, data: prev.data.map((p) => (p.id === monitorId ? applyCheckEvent(p, event.data!) : p)) }
          : prev,
      );
    },
    { debounceMs: 0, enabled: !filters.status },
  );

  return {
    platforms: data?.data ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 10,
    reload,
    ...rest,
  };
};

/** Every platform in the organization (for dropdowns and lookups). */
export const useAllPlatforms = () => {
  const { data, ...rest } = useApiData(() => platformService.listAll(), [], {
    errorMessage: 'We could not load your platforms.',
    liveEvents: LIVE.monitorConfig,
  });
  return { platforms: data ?? [], ...rest };
};
