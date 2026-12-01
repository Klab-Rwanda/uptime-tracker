import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LoginCredentials } from '../../auth/types/auth.types';
import { adminAuthService, type AdminAuthSession } from './adminAuthService';

interface AdminAuthValue {
  session: AdminAuthSession | null;
  loading: boolean;
  isTestMode: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminAuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void adminAuthService.currentUser().then((current) => {
      if (active) setSession(current);
    }).catch(() => {
      if (active) setSession(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setLoading(true);
    setError(null);
    try {
      const next = await adminAuthService.login(credentials);
      setSession(next);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'We could not sign you in. Please try again.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminAuthService.logout();
    } finally {
      setSession(null);
      setError(null);
    }
  }, []);

  const value = useMemo(() => ({ session, loading, isTestMode: adminAuthService.isTestMode, error, login, logout }), [session, loading, error, login, logout]);
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return value;
}
