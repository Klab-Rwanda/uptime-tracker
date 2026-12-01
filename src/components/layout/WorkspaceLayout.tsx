import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { OrganizationProvider } from '../../contexts/OrganizationContext';
import { RealtimeProvider } from '../../contexts/RealtimeContext';
import { LiveIncidentToasts } from './LiveIncidentToasts';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceTopNav } from './WorkspaceTopNav';
import { OrganizationGate } from './OrganizationGate';

export const WorkspaceLayout = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <OrganizationProvider>
      <RealtimeProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <WorkspaceSidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
        <div className="md:pl-64">
          <WorkspaceTopNav onOpenMenu={() => setMobileNavOpen(true)} />
          <main className="min-h-[calc(100vh-57px)]">
            <OrganizationGate>
              <Outlet />
            </OrganizationGate>
          </main>
        </div>
      </div>
      <LiveIncidentToasts />
      </RealtimeProvider>
    </OrganizationProvider>
  );
};
