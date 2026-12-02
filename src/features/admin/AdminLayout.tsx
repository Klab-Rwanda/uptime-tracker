import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, Building2, ClipboardList, LayoutDashboard, LogOut, Menu, FolderKanban, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { adminService } from './adminService';
import type { Organization } from '../client/services/organizationsService';
import { useAdminAuth } from './auth/AdminAuthContext';

const links = [
  ['Overview', '/admin', LayoutDashboard],
  ['Organizations', '/admin/organizations', Building2],
  ['Projects', '/admin/projects', FolderKanban],
  ['Audit logs', '/admin/audit-logs', ClipboardList],
] as const;

export function AdminLayout() {
  const { session, logout, isTestMode } = useAdminAuth();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(!isTestMode);
  const [error, setError] = useState<unknown>(null);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    if (isTestMode) { setOrgs([]); setError(null); setOrgsLoading(false); return; }
    let active = true;
    setOrgsLoading(true);
    adminService.organizations().then((items) => { if (active) setOrgs(items); }).catch((err: unknown) => {
      if (active) setError(err);
    }).finally(() => { if (active) setOrgsLoading(false); });
    return () => { active = false; };
  }, [isTestMode]);

  useEffect(() => { document.documentElement.classList.toggle('dark', isDark); }, [isDark]);

  return <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
    {mobile && <button aria-label="Close navigation" onClick={() => setMobile(false)} className="fixed inset-0 z-40 bg-black/40 md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 ${mobile ? 'translate-x-0' : '-translate-x-full'} transition-transform md:translate-x-0`}>
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700">
        <div className="flex items-center gap-2"><span className="rounded-lg bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300"><Activity size={18}/></span><span className="font-bold text-gray-900 dark:text-white">PulseMonitor</span></div>
        <button aria-label="Close navigation" className="md:hidden" onClick={() => setMobile(false)}><X size={18}/></button>
      </div>
      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {links.map(([name, to, Icon]) => <NavLink end={to === '/admin'} onClick={() => setMobile(false)} key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'}`}><Icon size={17}/>{name}</NavLink>)}
      </nav>
      <div className="border-t border-gray-100 p-4 dark:border-gray-700">
        <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">{session?.user.name || session?.user.email}</p>
        <p className="mb-2 truncate text-xs text-gray-500">{session?.user.email}</p>
        {isTestMode && <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">Test mode · Not connected to backend</p>}
        {!isTestMode && <NavLink to="/" className="mb-2 block text-xs text-indigo-600 dark:text-indigo-400">Open client dashboard</NavLink>}
        <button onClick={() => { void logout().catch(() => undefined).finally(() => navigate('/admin/login', { replace: true })); }} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"><LogOut size={15}/>Sign out</button>
      </div>
    </aside>
    <div className="md:pl-64">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-100 bg-white px-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-3"><button className="text-gray-600 dark:text-gray-300 md:hidden" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu size={20}/></button><span className="text-sm font-semibold text-gray-900 dark:text-white">Platform administration</span>{isTestMode && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Test mode</span>}</div>
        <ThemeToggle/>
      </header>
      <main>
        <Outlet context={{ orgs, orgsLoading, organizationError: error, isTestMode }}/>
      </main>
    </div>
  </div>;
}
