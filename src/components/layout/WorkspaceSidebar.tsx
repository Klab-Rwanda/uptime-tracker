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
  Server,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSuperAdmin } from '../../contexts/SuperAdminContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { roleLabel } from '../../features/client/services/organizationsService';
import { ProfileMenu } from './ProfileMenu';
import { SidebarNavItem } from './SidebarNavItem';
import { Logo } from '../ui/Logo';
import { useApiData } from '../../hooks/useApiData';
import { LIVE } from '../../services/realtimeEvents';
import { dashboardService } from '../../features/client/services/dashboardService';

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
  { label: 'Incidents', path: '/incidents', icon: AlertTriangle, end: true },
  { label: 'Active incidents', path: '/incidents/active', icon: AlertTriangle },
  { label: 'Check logs', path: '/logs', icon: Activity },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Status pages', path: '/status-pages', icon: Globe },
  { label: 'Maintenance', path: '/maintenance', icon: CalendarClock },
];

const ADMIN_ITEMS: NavItem[] = [
  { label: 'Team', path: '/company/team', icon: Users },
  { label: 'API keys', path: '/api-keys', icon: KeyRound },
  { label: 'Activity log', path: '/activity', icon: History },
];

/** Shown only when the backend confirms platform-wide access. */
const SUPER_ADMIN_ITEMS: NavItem[] = [{ label: 'Super admin', path: '/admin', icon: ShieldCheck }];

export const WorkspaceSidebar = ({ mobileOpen, onClose, collapsed }: { mobileOpen: boolean; onClose: () => void; collapsed: boolean }) => {
  const { user } = useAuth();
  const { isSuperAdmin } = useSuperAdmin();
  const { organizations, organizationId, role, selectOrganization } = useOrganization();
  // Counts beside Monitor, Projects and Incidents. Optional: the links work without them.
  const { data: dashboard } = useApiData(() => dashboardService.getDashboard(10), [], {
    enabled: !!organizationId,
    liveEvents: LIVE.everything,
    liveDebounceMs: 5000,
  });
  const openIncidents = dashboard?.recent_incidents.filter((i) => i.status !== 'resolved').length ?? 0;
  const badges: Record<string, { value: number; alert?: boolean; label: string } | undefined> = dashboard
    ? {
        '/monitor': { value: dashboard.monitors.length, label: `${dashboard.monitors.length} monitors` },
        '/projects': { value: dashboard.total_projects, label: `${dashboard.total_projects} projects` },
        '/incidents': { value: openIncidents, alert: true, label: `${openIncidents} open incidents` },
      }
    : {};

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={`dashboard-sidebar ${collapsed ? 'sidebar-collapsed' : ''} fixed inset-y-0 left-0 z-50 box-border flex flex-col overflow-x-hidden border-r border-gray-200 bg-white transition-[width,transform] duration-200 ease-in-out dark:border-gray-700 dark:bg-gray-800 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 w-64' : `-translate-x-full w-64 lg:translate-x-0 ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'}`
        }`}
        aria-label="Main navigation"
      >
        <div className={`flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-700 ${collapsed ? 'px-5 lg:justify-center lg:px-0' : 'px-5'}`}>
          <div className={`flex min-w-0 items-center gap-2.5 ${collapsed ? 'lg:justify-center' : ''}`}>
            <Logo size="sm" showName={false} />
            <div className={`min-w-0 leading-tight ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="pulsemonitor-wordmark block truncate text-base font-bold tracking-tight text-gray-900 dark:text-white">PulseMonitor</span>
              <span className="block truncate text-xs text-gray-500 dark:text-gray-400">Workspace · {role ? roleLabel(role) : 'Member'}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {organizations.length > 0 && (
          <div className={`shrink-0 border-b border-gray-100 px-4 py-3 dark:border-gray-700 ${collapsed ? 'lg:hidden' : ''}`}>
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

        <nav className="sidebar-nav min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2 py-3">
          {[
            { heading: null, items: NAV_ITEMS },
            { heading: 'Organization', items: ADMIN_ITEMS },
            ...(isSuperAdmin ? [{ heading: 'Platform', items: SUPER_ADMIN_ITEMS }] : []),
          ].map(({ heading, items }) => (
            <div key={heading ?? 'main'} className={heading ? 'mt-4' : ''}>
              {heading && (
                collapsed ? <><div key={`${heading}-divider`} className="sidebar-section-divider mx-auto my-3 hidden border-t border-gray-200 dark:border-gray-700 lg:block" /><p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400 lg:hidden">{heading}</p></> :
                <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">{heading}</p>
              )}
              <div className="space-y-0.5">
                {items.map(({ label, path, icon, end }) => (
                  <SidebarNavItem
                    key={path}
                    path={path}
                    label={label}
                    icon={icon}
                    end={end}
                    onNavigate={onClose}
                    collapsed={collapsed}
                    badge={badges[path]}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className={`sidebar-profile shrink-0 border-t border-gray-100 py-3 dark:border-gray-700 ${collapsed ? 'px-0' : 'px-3'}`}>
          {user && <ProfileMenu collapsed={collapsed} />}
        </div>
      </aside>
    </>
  );
};
