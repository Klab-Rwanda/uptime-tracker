import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowLeft, Building2, ClipboardList, LayoutDashboard, LogOut, Menu, ShieldCheck, Users, X } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';

const LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Organizations', to: '/admin/organizations', icon: Building2, end: false },
  { label: 'Users', to: '/admin/users', icon: Users, end: false },
  { label: 'Admin activity', to: '/admin/actions', icon: ClipboardList, end: false },
];

export const SuperAdminLayout = () => {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside
        aria-label="Super admin navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform dark:border-gray-700 dark:bg-gray-800 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-indigo-600 text-white">
              <ShieldCheck size={19} />
            </span>
            <span>
              <span className="block text-sm font-bold text-gray-900 dark:text-white">PulseMonitor</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">Super admin</span>
            </span>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded p-1 text-gray-500 md:hidden">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
          {LINKS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-indigo-600 dark:text-gray-300 dark:hover:bg-gray-700'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-gray-100 px-4 py-4 text-sm dark:border-gray-700">
          <p className="truncate font-medium text-gray-900 dark:text-white">{user?.name || user?.email}</p>
          <p className="mb-2 truncate text-xs text-gray-500 dark:text-gray-400">{user?.email}</p>
          <Link to="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-2 text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700">
            <ArrowLeft size={15} />
            Back to my workspace
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded p-1.5 text-gray-600 dark:text-gray-300 md:hidden">
              <Menu size={20} />
            </button>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Managing every organization on the platform</span>
          </div>
          <ThemeToggle />
        </header>
        <main className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
