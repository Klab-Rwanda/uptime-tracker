import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getUserMessage } from '../services/apiClient';
import { getActiveOrganizationId, setActiveOrganizationId } from '../services/organizationStore';
import { organizationsService, type Organization } from '../features/client/services/organizationsService';

interface OrganizationContextValue {
  organizations: Organization[];
  organization: Organization | null;
  organizationId: string | null;
  role: string | null;
  loading: boolean;
  error: string | null;
  selectOrganization: (organizationId: string) => void;
  createOrganization: (name: string) => Promise<Organization>;
  renameOrganization: (name: string) => Promise<void>;
  reload: () => Promise<void>;
}

const OrganizationContext = createContext<OrganizationContextValue | undefined>(undefined);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState<string | null>(getActiveOrganizationId());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applySelection = useCallback((list: Organization[], preferredId?: string | null) => {
    const selected =
      list.find((org) => org.id === preferredId) ??
      list.find((org) => org.id === getActiveOrganizationId()) ??
      list[0] ??
      null;
    setActiveOrganizationId(selected?.id ?? null);
    setOrganizationId(selected?.id ?? null);
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await organizationsService.getOrganizations();
      setOrganizations(list);
      applySelection(list);
    } catch (err) {
      setError(getUserMessage(err, 'We could not load your organizations. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [applySelection]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selectOrganization = useCallback(
    (id: string) => {
      if (!organizations.some((org) => org.id === id)) return;
      setActiveOrganizationId(id);
      setOrganizationId(id);
    },
    [organizations],
  );

  const createOrganization = useCallback(
    async (name: string) => {
      const created = await organizationsService.createOrganization(name);
      const list = await organizationsService.getOrganizations().catch(() => [...organizations, created]);
      setOrganizations(list);
      applySelection(list, created.id);
      return created;
    },
    [organizations, applySelection],
  );

  const renameOrganization = useCallback(
    async (name: string) => {
      if (!organizationId) return;
      const updated = await organizationsService.renameOrganization(organizationId, name);
      setOrganizations((prev) => prev.map((org) => (org.id === organizationId ? { ...org, ...updated } : org)));
    },
    [organizationId],
  );

  const organization = useMemo(
    () => organizations.find((org) => org.id === organizationId) ?? null,
    [organizations, organizationId],
  );

  const value = useMemo<OrganizationContextValue>(
    () => ({
      organizations,
      organization,
      organizationId: organization?.id ?? null,
      role: organization?.role ?? null,
      loading,
      error,
      selectOrganization,
      createOrganization,
      renameOrganization,
      reload,
    }),
    [organizations, organization, loading, error, selectOrganization, createOrganization, renameOrganization, reload],
  );

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>;
}

export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (!context) throw new Error('useOrganization must be used within an OrganizationProvider');
  return context;
}
