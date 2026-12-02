import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  Briefcase,
  CalendarClock,
  Globe,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSuperAdmin } from '../../contexts/SuperAdminContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { roleLabel } from '../../features/client/services/organizationsService';

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Monitor', path: '/monitor', icon: Server },
  { label: 'Projects', path: '/projects', icon: Briefcase },
  { label: 'Incidents', path: '/incidents', icon: AlertTriangle },
  { label: 'Check logs', path: '/logs', icon: Activity },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Status pages', path: '/status-pages', icon: Globe },
  { label: 'Maintenance', path: '/maintenance', icon: CalendarClock },
];

const ADMIN_ITEMS: NavItem[] = [
  { label: 'Team', path: '/company/team', icon: Users },
  { label: 'API keys', path: '/api-keys', icon: KeyRound },
  { label: 'Activity log', path: '/activity', icon: History },
  { label: 'Settings', path: '/settings', icon: SettingsIcon },
];

/** Shown only when the backend confirms platform-wide access. */
const SUPER_ADMIN_ITEMS: NavItem[] = [{ label: 'Super admin', path: '/admin', icon: ShieldCheck }];

export const WorkspaceSidebar = ({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) => {
  const { user, signOut } = useAuth();
  const { isSuperAdmin } = useSuperAdmin();
  const { organizations, organizationId, role, selectOrganization } = useOrganization();

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform duration-200 dark:border-gray-700 dark:bg-gray-800 md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-400">
              <Activity size={20} strokeWidth={2.5} />
            </div>
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">PulseMonitor</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {organizations.length > 0 && (
          <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-700">
            <label htmlFor="org-switcher" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              Organization
            </label>
            {organizations.length > 1 ? (
              <select
                id="org-switcher"
                value={organizationId ?? ''}
                onChange={(e) => selectOrganization(e.target.value)}
                className="block w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">{organizations[0].name}</p>
            )}
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {[
            { heading: null, items: NAV_ITEMS },
            { heading: 'Organization', items: ADMIN_ITEMS },
            ...(isSuperAdmin ? [{ heading: 'Platform', items: SUPER_ADMIN_ITEMS }] : []),
          ].map(({ heading, items }) => (
            <div key={heading ?? 'main'} className={heading ? 'mt-4' : ''}>
              {heading && (
                <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">{heading}</p>
              )}
              <div className="space-y-0.5">
                {items.map(({ label, path, icon: Icon, end }) => (
                  <NavLink
                    key={path}
                    to={path}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-indigo-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-indigo-400'
                      }`
                    }
                  >
                    <Icon size={18} strokeWidth={2} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-gray-100 px-4 py-4 dark:border-gray-700">
          {user && (
            <div className="mb-3 min-w-0">
              <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{user.name || user.email}</p>
              {user.name && user.email && (
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
              )}
              {role && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{roleLabel(role)}</p>}
            </div>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            <LogOut size={16} strokeWidth={1.5} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
};
