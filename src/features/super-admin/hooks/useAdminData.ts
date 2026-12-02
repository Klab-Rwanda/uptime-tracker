import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { useSuperAdmin } from '../../../contexts/SuperAdminContext';

/**
 * Loads super admin data. Unlike useApiData it isn't tied to an organization.
 * A 404 can mean access was revoked mid-session, so it triggers a re-check.
 */
export function useAdminData<T>(fetcher: () => Promise<T>, deps: DependencyList, errorMessage: string) {
  const { recheck } = useSuperAdmin();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, deps);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await run();
      if (request === latest.current) setData(result);
    } catch (err) {
      if (request !== latest.current) return;
      setError(getUserMessage(err, errorMessage));
      if (err instanceof ApiError && err.status === 404) void recheck();
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [run, errorMessage, recheck]);

  useEffect(() => {
    void reload();
    return () => {
      latest.current += 1; // ignore responses for a page we've left
    };
  }, [reload]);

  return { data, setData, loading, error, reload };
}
