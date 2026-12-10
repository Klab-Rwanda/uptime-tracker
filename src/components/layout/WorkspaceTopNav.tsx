import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { notificationsService } from '../../features/notifications/services/notificationsService';
import { ThemeToggle } from '../ui/ThemeToggle';
import { LiveStatusIndicator } from './LiveStatusIndicator';
import { WorkspaceSearch } from './WorkspaceSearch';
import { useRealtimeEvent } from '../../contexts/RealtimeContext';
import { LIVE } from '../../services/realtimeEvents';

const TITLES: Array<[RegExp, string]> = [
  [/^\/$/, 'Overview'],
  [/^\/dashboard$/, 'Overview'],
  [/^\/platforms(?:\/.*)?$/, 'Platforms'],
  [/^\/monitor\/add$/, 'Add monitor'],
  [/^\/monitor\/edit\/[^/]+$/, 'Edit monitor'],
  [/^\/monitor\/[^/]+$/, 'Monitor details'],
  [/^\/monitor$/, 'Monitor'],
  [/^\/projects\/add$/, 'Add project'],
  [/^\/projects\/edit\/[^/]+$/, 'Edit project'],
  [/^\/projects\/[^/]+$/, 'Project details'],
  [/^\/projects$/, 'Projects'],
  [/^\/incidents\/[^/]+$/, 'Incident details'],
  [/^\/incidents$/, 'Incidents'],
  [/^\/logs$/, 'Check logs'],
  [/^\/notifications\/preferences$/, 'Alert channels'],
  [/^\/notifications\/[^/]+$/, 'Notification'],
  [/^\/notifications$/, 'Notifications'],
  [/^\/company\/team$/, 'Team'],
  [/^\/settings$/, 'Settings'],
  [/^\/status-pages\/new$/, 'New status page'],
  [/^\/status-pages\/[^/]+\/edit$/, 'Edit status page'],
  [/^\/status-pages$/, 'Status pages'],
  [/^\/maintenance$/, 'Maintenance'],
  [/^\/api-keys$/, 'API keys'],
  [/^\/activity$/, 'Activity log'],
];

const UNREAD_REFRESH_MS = 60_000;

export const WorkspaceTopNav = ({ onOpenMenu, onToggleSidebar, sidebarCollapsed }: { onOpenMenu: () => void; onToggleSidebar: () => void; sidebarCollapsed: boolean }) => {
  const { pathname } = useLocation();
  const { organizationId } = useOrganization();
  const [unread, setUnread] = useState(0);
  const [liveTick, setLiveTick] = useState(0);

  // New or resolved incidents change the unread count.
  useRealtimeEvent(LIVE.incidents, () => setLiveTick((n) => n + 1));

  const title = TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'Dashboard';

  useEffect(() => {
    if (!organizationId) {
      setUnread(0);
      return;
    }
    let cancelled = false;
    const load = () =>
      notificationsService
        .getUnreadCount()
        .then((count) => !cancelled && setUnread(count))
        .catch(() => undefined); // The badge is optional; never interrupt the page for it.
    void load();
    const timer = setInterval(load, UNREAD_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [organizationId, pathname, liveTick]);

  return (
    <header className="dashboard-topbar sticky top-0 z-30 border-b border-gray-100 bg-white dark:border-gray-700 dark:bg-gray-800">
      <div className="dashboard-topbar-inner flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="dashboard-topbar-group flex h-11 min-w-0 flex-1 items-center gap-3">
          <button type="button" onClick={onToggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden h-11 min-h-11 items-center justify-center rounded-lg p-2 leading-none text-gray-600 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-300 dark:hover:bg-gray-700 lg:inline-flex">
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <button
            type="button"
            onClick={onOpenMenu}
            className="inline-flex h-11 min-h-11 items-center justify-center rounded-xl p-1.5 leading-none text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <nav aria-label="Breadcrumb" className="inline-flex h-11 items-center text-sm leading-none">
            <Link to="/dashboard" className="inline-flex items-center text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400">Workspace</Link>
            <span aria-hidden="true" className="mx-2 text-gray-300 dark:text-gray-600">/</span>
            <span aria-current="page" className="font-semibold text-gray-900 dark:text-white">{title}</span>
          </nav>
          <div className="ml-2 flex min-w-0 flex-1 justify-center px-2">
            <WorkspaceSearch />
          </div>
        </div>

        <div className="dashboard-topbar-group flex h-11 items-center gap-2">
        <LiveStatusIndicator />
        <ThemeToggle />
        <Link
          to="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        >
          <Bell size={18} strokeWidth={1.5} />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Link>
        </div>
      </div>
    </header>
  );
};
