import type { AuthUser, LoginCredentials } from '../../auth/types/auth.types';
import { authService } from '../../auth/services/authService';

export interface AdminAuthSession {
  user: AuthUser;
  mode: 'test' | 'backend';
}

const testLoginEnabled = import.meta.env.DEV && import.meta.env.VITE_ADMIN_TEST_LOGIN === 'true';

export const adminAuthService = {
  isTestMode: testLoginEnabled,

  async login(credentials: LoginCredentials): Promise<AdminAuthSession> {
    if (testLoginEnabled) {
      const testAuth = await import('./adminTestAuth.local');
      return testAuth.loginWithTestCredentials(credentials);
    }

    const session = await authService.login(credentials);
    return { user: session.user, mode: 'backend' };
  },

  async currentUser(): Promise<AdminAuthSession | null> {
    if (testLoginEnabled) {
      const testAuth = await import('./adminTestAuth.local');
      return testAuth.getTestSession();
    }

    const user = await authService.getCurrentUser();
    return user ? { user, mode: 'backend' } : null;
  },

  async logout(): Promise<void> {
    if (testLoginEnabled) {
      const testAuth = await import('./adminTestAuth.local');
      testAuth.clearTestSession();
      return;
    }
    await authService.logout();
  },
};
