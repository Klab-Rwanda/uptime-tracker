import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { OrganizationProvider } from '../../contexts/OrganizationContext';
import { RealtimeProvider } from '../../contexts/RealtimeContext';
import { LiveIncidentToasts } from './LiveIncidentToasts';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceTopNav } from './WorkspaceTopNav';
import { OrganizationGate } from './OrganizationGate';

export const WorkspaceLayout = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('pulse-sidebar-collapsed') === 'true');
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem('pulse-sidebar-collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileNavOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);
  useEffect(() => setMobileNavOpen(false), [location.pathname]);

  return (
    <OrganizationProvider>
      <RealtimeProvider>
      <div className="dashboard-app flex h-dvh min-h-0 overflow-hidden bg-gray-50 dark:bg-gray-900">
        <WorkspaceSidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} collapsed={sidebarCollapsed} />
        <div className={`flex h-full min-h-0 min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-in-out ${sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
          <WorkspaceTopNav onOpenMenu={() => setMobileNavOpen(true)} onToggleSidebar={() => setSidebarCollapsed((value) => !value)} sidebarCollapsed={sidebarCollapsed} />
          <main className="dashboard-main min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain">
            <div className="dashboard-shell pt-3 sm:pt-5 lg:pt-6">
              <OrganizationGate><div key={location.pathname} className="dashboard-route-enter"><Outlet /></div></OrganizationGate>
            </div>
          </main>
        </div>
      </div>
      <LiveIncidentToasts />
      </RealtimeProvider>
    </OrganizationProvider>
  );
};
