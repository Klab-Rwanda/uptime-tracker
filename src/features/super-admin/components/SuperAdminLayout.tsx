import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Building2, ClipboardList, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Users, X } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import { ProfileMenu } from '../../../components/layout/ProfileMenu';
import { SidebarNavItem } from '../../../components/layout/SidebarNavItem';
import { Logo } from '../../../components/ui/Logo';

const LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Organizations', to: '/admin/organizations', icon: Building2, end: false },
  { label: 'Users', to: '/admin/users', icon: Users, end: false },
  { label: 'Admin activity', to: '/admin/actions', icon: ClipboardList, end: false },
];

export const SuperAdminLayout = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pulse-admin-sidebar-collapsed') === 'true');
  const location = useLocation();
  useEffect(() => localStorage.setItem('pulse-admin-sidebar-collapsed', String(collapsed)), [collapsed]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="dashboard-app flex h-dvh min-h-0 overflow-hidden bg-gray-50 dark:bg-gray-900">
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside
        aria-label="Super admin navigation"
        className={`dashboard-sidebar ${collapsed ? 'sidebar-collapsed' : ''} fixed inset-y-0 left-0 z-50 box-border flex flex-col overflow-x-hidden border-r border-gray-200 bg-white transition-[width,transform] duration-200 ease-in-out dark:border-gray-700 dark:bg-gray-800 lg:translate-x-0 ${
          open ? 'translate-x-0 w-64' : `-translate-x-full w-64 lg:translate-x-0 ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'}`
        }`}
      >
        <div className={`flex h-16 shrink-0 items-center justify-between border-b border-gray-100 dark:border-gray-700 ${collapsed ? 'px-5 lg:justify-center lg:px-0' : 'px-5'}`}>
          <div className={`flex min-w-0 items-center gap-2.5 ${collapsed ? 'lg:justify-center' : ''}`}>
            <Logo size="sm" showName={false} />
            <div className={`min-w-0 leading-tight ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="pulsemonitor-wordmark block truncate text-base font-bold tracking-tight text-gray-900 dark:text-white">PulseMonitor</span>
              <span className="block truncate text-xs text-gray-500 dark:text-gray-400">Super admin</span>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-xl p-1 text-gray-500 lg:hidden">
            <X size={18} />
          </button>
        </div>
        <nav className="sidebar-nav min-h-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto px-2 py-3">
          {LINKS.map(({ label, to, icon: Icon, end }) => (
            <SidebarNavItem
              key={to}
              path={to}
              label={label}
              icon={Icon}
              end={end}
              onNavigate={() => setOpen(false)}
              collapsed={collapsed}
            />
          ))}
        </nav>
        <div className={`sidebar-profile shrink-0 border-t border-gray-100 py-3 text-sm dark:border-gray-700 ${collapsed ? 'px-0' : 'px-3'}`}>
          <div className={collapsed ? 'px-2 lg:hidden' : ''}>
          <Link to="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-2 text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700">
            <ArrowLeft size={15} />
            Back to my workspace
          </Link>
          </div>
          {user && <ProfileMenu collapsed={collapsed} />}
        </div>
      </aside>

      <div className={`flex h-full min-h-0 min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-in-out ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <header className="dashboard-topbar sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-100 bg-white px-4 dark:border-gray-700 dark:bg-gray-800 sm:px-6 lg:px-8">
          <div className="dashboard-topbar-group flex h-11 items-center gap-3">
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden h-11 min-h-11 items-center justify-center rounded-lg p-2 leading-none text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-300 dark:hover:bg-gray-700 lg:inline-flex">{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="inline-flex h-11 min-h-11 items-center justify-center rounded-xl p-1.5 leading-none text-gray-600 dark:text-gray-300 lg:hidden">
              <Menu size={20} />
            </button>
            <span className="inline-flex h-11 items-center text-sm font-medium leading-none text-gray-600 dark:text-gray-300">Managing every organization on the platform</span>
          </div>
          <ThemeToggle />
        </header>
        <main className="dashboard-main min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-8 pt-3 sm:px-6 sm:pt-5 lg:px-8 lg:pt-6">
          <div key={location.pathname} className="dashboard-shell mx-auto max-w-6xl dashboard-route-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
