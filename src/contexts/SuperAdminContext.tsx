import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../services/apiClient';
import { superAdminApi } from '../services/superAdminApi';
import { useAuth } from './AuthContext';

/**
 * Whether the signed-in user is a platform super admin.
 *
 * The backend is the only authority: access is granted when, and only when,
 * GET /v1/admin/stats succeeds. Nothing is read from or saved to the browser,
 * so it can't be faked by editing local storage. Every admin endpoint enforces
 * the same rule, so this only decides what to show.
 *
 * "unknown" means the check itself failed (network, server error). It is
 * treated as no access, with a chance to retry.
 */
export type SuperAdminStatus = 'checking' | 'granted' | 'denied' | 'unknown';

interface SuperAdminValue {
  status: SuperAdminStatus;
  isSuperAdmin: boolean;
  /** Re-checks access without hiding the current page while it runs. */
  recheck: () => Promise<void>;
}

const SuperAdminContext = createContext<SuperAdminValue | undefined>(undefined);

export function SuperAdminProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  // Remember whose answer this is, so one user's access never carries over to another.
  const [result, setResult] = useState<{ userId: string; status: SuperAdminStatus } | null>(null);
  const latest = useRef(0);

  const recheck = useCallback(async () => {
    const request = ++latest.current;
    if (!userId) return;
    let status: SuperAdminStatus;
    try {
      await superAdminApi.stats();
      status = 'granted';
    } catch (err) {
      const refused = err instanceof ApiError && [401, 403, 404].includes(err.status);
      status = refused ? 'denied' : 'unknown';
    }
    if (request === latest.current) setResult({ userId, status });
  }, [userId]);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const status: SuperAdminStatus = !userId ? 'denied' : result?.userId === userId ? result.status : 'checking';
  const value = useMemo(() => ({ status, isSuperAdmin: status === 'granted', recheck }), [status, recheck]);
  return <SuperAdminContext.Provider value={value}>{children}</SuperAdminContext.Provider>;
}

export function useSuperAdmin() {
  const context = useContext(SuperAdminContext);
  if (!context) throw new Error('useSuperAdmin must be used within a SuperAdminProvider');
  return context;
}
