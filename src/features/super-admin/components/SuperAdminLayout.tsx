import { useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, ClipboardList, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Search, Users, X } from 'lucide-react';
import { superAdminApi, type PlatformStats } from '../../../services/superAdminApi';
import { useAdminData } from '../hooks/useAdminData';
import { useAuth } from '../../../contexts/AuthContext';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import { ProfileMenu } from '../../../components/layout/ProfileMenu';
import { SidebarNavItem } from '../../../components/layout/SidebarNavItem';
import { Logo } from '../../../components/ui/Logo';

type Count = (stats: PlatformStats) => { value: number; alert?: boolean; label: string };

const GROUPS: { title: string; links: { label: string; to: string; icon: typeof Users; end: boolean; count?: Count }[] }[] = [
  {
    title: 'Platform',
    links: [
      { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true, count: (s) => ({ value: s.open_incidents, alert: true, label: `${s.open_incidents} open incidents` }) },
      { label: 'Organizations', to: '/admin/organizations', icon: Building2, end: false, count: (s) => ({ value: s.organizations, label: `${s.organizations} organizations` }) },
      { label: 'Users', to: '/admin/users', icon: Users, end: false, count: (s) => ({ value: s.users, label: `${s.users} users` }) },
    ],
  },
  {
    title: 'Admin',
    links: [{ label: 'Admin activity', to: '/admin/actions', icon: ClipboardList, end: false }],
  },
];

/** Searches organizations, or users when the text looks like an email address. */
const AdminSearch = () => {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = term.trim();
    if (!q) return;
    navigate(`/admin/${q.includes('@') ? 'users' : 'organizations'}?q=${encodeURIComponent(q)}`);
    setTerm('');
  };
  return (
    <form role="search" onSubmit={submit} className="relative hidden w-full max-w-sm sm:block">
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <label htmlFor="admin-search" className="sr-only">Search organizations, or users by email</label>
      <input
        id="admin-search"
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Search organizations, or users by email…"
        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-indigo-900/40"
      />
    </form>
  );
};

export const SuperAdminLayout = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pulse-admin-sidebar-collapsed') === 'true');
  const location = useLocation();
  // Counts beside the links; refreshed whenever the page changes.
  const { data: stats } = useAdminData(() => superAdminApi.stats(), [location.pathname], 'We could not load the totals.');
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
          {GROUPS.map((group) => (
            <div key={group.title} className="pb-3">
              <p className={`px-4 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 ${collapsed ? 'lg:hidden' : ''}`}>{group.title}</p>
              {group.links.map(({ label, to, icon: Icon, end, count }) => (
                <SidebarNavItem
                  key={to}
                  path={to}
                  label={label}
                  icon={Icon}
                  end={end}
                  onNavigate={() => setOpen(false)}
                  collapsed={collapsed}
                  badge={stats && count ? count(stats) : undefined}
                />
              ))}
            </div>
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
          <div className="dashboard-topbar-group flex h-11 min-w-0 flex-1 items-center gap-3">
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden h-11 min-h-11 items-center justify-center rounded-lg p-2 leading-none text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-300 dark:hover:bg-gray-700 lg:inline-flex">{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="inline-flex h-11 min-h-11 items-center justify-center rounded-xl p-1.5 leading-none text-gray-600 dark:text-gray-300 lg:hidden">
              <Menu size={20} />
            </button>
            <span className="inline-flex h-11 items-center text-sm font-medium leading-none text-gray-600 dark:text-gray-300 sm:hidden">Super admin</span>
            <AdminSearch />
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
