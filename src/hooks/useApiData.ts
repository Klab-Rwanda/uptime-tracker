import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { getUserMessage } from '../services/apiClient';
import { useOrganization } from '../contexts/OrganizationContext';
import { useRealtimeEvent } from '../contexts/RealtimeContext';
import { type RealtimeEvent } from '../services/realtimeEvents';

interface ApiDataState<T> {
  data: T | null;
  /** True only until the first response arrives. */
  loading: boolean;
  /** True while re-fetching after the first load. */
  refreshing: boolean;
  /** A message that is safe to show to users. */
  error: string | null;
  reload: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

/**
 * Loads data from the API and re-runs whenever `deps` or the active
 * organization changes. Stale responses from earlier requests are ignored.
 */
export function useApiData<T>(
  fetcher: () => Promise<T>,
  deps: DependencyList,
  options: {
    errorMessage?: string;
    enabled?: boolean;
    /** Re-fetch silently when one of these live events arrives. */
    liveEvents?: readonly string[];
    /** Only react to events that pass this check (e.g. about this monitor). */
    liveFilter?: (event: RealtimeEvent) => boolean;
    /** Coalesce bursts of events; defaults to 1.5s. */
    liveDebounceMs?: number;
  } = {},
): ApiDataState<T> {
  const { organizationId } = useOrganization();
  const { errorMessage = 'We could not load this data. Please try again.', enabled = true } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const hasLoaded = useRef(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, [organizationId, ...deps]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const id = ++requestId.current;
    if (hasLoaded.current) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await run();
      if (id !== requestId.current) return;
      setData(result);
      hasLoaded.current = true;
    } catch (err) {
      if (id !== requestId.current) return;
      setError(getUserMessage(err, errorMessage));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [run, enabled, errorMessage]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /**
   * Background refresh for live events: no spinner, and a failure keeps the
   * data already on screen rather than replacing it with an error.
   */
  const reloadSilently = useCallback(async () => {
    if (!enabled || !hasLoaded.current) return;
    // Don't bump requestId: a manual reload started meanwhile must win, and its
    // own spinner/error handling must still complete.
    const startedAt = requestId.current;
    try {
      const result = await run();
      if (startedAt === requestId.current) setData(result);
    } catch {
      // Keep showing the last good data; the next event or a manual refresh retries.
    }
  }, [run, enabled]);

  useRealtimeEvent(options.liveEvents ?? [], () => void reloadSilently(), {
    enabled: enabled && Boolean(options.liveEvents?.length),
    filter: options.liveFilter,
    debounceMs: options.liveDebounceMs ?? 1500,
  });

  return { data, loading, refreshing, error, reload, setData };
}

/** Debounces a fast-changing value such as a search box. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
