import { useApiData } from '../../../hooks/useApiData';
import { ApiError } from '../../../services/apiClient';
import { requireOrganizationId } from '../../../services/organizationStore';
import { LIVE, isAboutMonitor } from '../../../services/realtimeEvents';
import { uptimeApi, type UptimePeriod } from '../../../services/monitoringApi';

/**
 * Resolves to null when the uptime endpoints aren't available (404), so pages
 * can quietly keep their fallback display instead of showing an error.
 */
const unlessMissing = async <T,>(request: () => Promise<T>): Promise<T | null> => {
  try {
    return await request();
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};

/** Uptime totals and chart buckets for one platform. `data` is null if unavailable. */
export const useUptime = (platformId: string, period: UptimePeriod) =>
  useApiData(() => unlessMissing(() => uptimeApi.forMonitor(platformId, period)), [platformId, period], {
    enabled: Boolean(platformId),
    errorMessage: 'We could not load uptime for this platform. Please try again.',
    liveEvents: LIVE.checks,
    liveFilter: isAboutMonitor(platformId),
    liveDebounceMs: 10_000,
  });

/** Uptime totals for every platform, keyed by platform id. `uptime` is null if unavailable. */
export const useOrganizationUptime = (period: UptimePeriod) => {
  const { data, ...rest } = useApiData(
    () => unlessMissing(() => uptimeApi.forOrganization(requireOrganizationId(), period)),
    [period],
    {
      errorMessage: 'We could not load uptime figures.',
      liveEvents: LIVE.checks,
      liveDebounceMs: 15_000,
    },
  );
  return { uptime: data, ...rest };
};
