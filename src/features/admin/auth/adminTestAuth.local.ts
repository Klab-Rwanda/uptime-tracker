import type { AuthUser, LoginCredentials } from '../../auth/types/auth.types';

// TODO: Remove this entire file when backend authentication is ready for the admin login.
const TEST_EMAIL = 'admin@gmail.com';
const TEST_PASSWORD = 'admin@123';
const STORAGE_KEY = 'pulse_admin_test_session';

export interface AdminTestSession {
  user: AuthUser;
  mode: 'test';
}

export const loginWithTestCredentials = ({ email, password }: LoginCredentials): AdminTestSession => {
  if (email.trim().toLowerCase() !== TEST_EMAIL || password !== TEST_PASSWORD) {
    throw new Error('Invalid email or password');
  }

  const session: AdminTestSession = {
    user: { id: 'local-admin', name: 'Admin', email: TEST_EMAIL, role: 'admin' },
    mode: 'test',
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
};

export const getTestSession = (): AdminTestSession | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session: unknown = JSON.parse(raw);
    if (typeof session === 'object' && session !== null && 'mode' in session && session.mode === 'test' && 'user' in session) {
      return session as AdminTestSession;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return null;
};

export const clearTestSession = () => localStorage.removeItem(STORAGE_KEY);
