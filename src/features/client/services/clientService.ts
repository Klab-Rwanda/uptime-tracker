import { requireOrganizationId } from '../../../services/organizationStore';
import {
  clientsApi,
  dashboardApi,
  paginate,
  projectsApi,
  type ApiClientRecord,
  type ApiProject,
  type ApiProjectSummary,
} from '../../../services/monitoringApi';
import { isMissingEndpoint, UserFacingError } from '../../../services/apiClient';
import type { Client, ClientFilters, ClientFormData, ClientListResponse } from '../types/client.types';

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const toClient = (project: ApiProject, summary?: ApiProjectSummary): Client => ({
  id: project.id,
  name: project.name,
  url: project.url ?? null,
  createdAt: project.created_at ?? null,
  updatedAt: project.updated_at ?? null,
  platformCount: summary?.total_monitors ?? 0,
  onlineCount: summary?.status_counts.up ?? 0,
  offlineCount: summary?.status_counts.down ?? 0,
});

const toApiClient = (client: ApiClientRecord): Client => ({
  id: client.id,
  name: client.name,
  url: client.url ?? null,
  createdAt: client.created_at ?? null,
  updatedAt: client.updated_at ?? null,
  platformCount: client.total_monitors ?? 0,
  onlineCount: client.status_counts?.up ?? 0,
  offlineCount: client.status_counts?.down ?? 0,
});

const extractClients = (payload: unknown): ApiClientRecord[] => {
  const data = isObj(payload) && 'data' in payload ? payload.data : payload;
  const list = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.items) ? data.items : [];
  return list.filter(
    (item): item is ApiClientRecord => isObj(item) && typeof item.id === 'string' && typeof item.name === 'string',
  );
};

const loadSummaries = async (organizationId: string) => {
  try {
    const dashboard = await dashboardApi.get(organizationId, 1);
    return new Map(dashboard.projects.map((p) => [p.id, p]));
  } catch {
    return new Map<string, ApiProjectSummary>();
  }
};

export const clientService = {
  listAll: async (): Promise<Client[]> => {
    const organizationId = requireOrganizationId();
    try {
      const clients = extractClients(await clientsApi.list(organizationId)).map(toApiClient);
      return clients.sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const projects = await projectsApi.list(organizationId);
      return projects.map((p) => toClient(p)).sort((a, b) => a.name.localeCompare(b.name));
    }
  },

  getClients: async (filters: ClientFilters = {}): Promise<ClientListResponse> => {
    const organizationId = requireOrganizationId();
    try {
      const clients = extractClients(await clientsApi.list(organizationId))
        .map(toApiClient)
        .sort((a, b) => a.name.localeCompare(b.name));
      const search = filters.search?.trim().toLowerCase();
      return paginate(
        clients.filter((c) => (search ? c.name.toLowerCase().includes(search) : true)),
        filters.page,
        filters.limit,
      );
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const [projects, summaries] = await Promise.all([projectsApi.list(organizationId), loadSummaries(organizationId)]);
      const search = filters.search?.trim().toLowerCase();
      const clients = projects
        .map((p) => toClient(p, summaries.get(p.id)))
        .filter((c) => (search ? c.name.toLowerCase().includes(search) : true))
        .sort((a, b) => a.name.localeCompare(b.name));
      return paginate(clients, filters.page, filters.limit);
    }
  },

  getClientById: async (id: string): Promise<Client> => {
    try {
      const client = (await clientsApi.get(id)).data;
      const summaries = await loadSummaries(client.organization_id ?? requireOrganizationId());
      const summary = summaries.get(client.id);
      return toApiClient({
        ...client,
        total_monitors: summary?.total_monitors ?? client.total_monitors,
        status_counts: summary?.status_counts ?? client.status_counts,
      });
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const project = await projectsApi.get(id);
      const summaries = await loadSummaries(project.organization_id);
      return toClient(project, summaries.get(project.id));
    }
  },

  createClient: async (data: ClientFormData): Promise<Client> => {
    const organizationId = requireOrganizationId();
    if (!data.name.trim()) throw new UserFacingError('Give this client a name.');
    try {
      return toApiClient((await clientsApi.create(organizationId, data.name.trim())).data);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      return toClient(await projectsApi.create(organizationId, data.name.trim()));
    }
  },

  updateClient: async (id: string, data: ClientFormData): Promise<Client> => {
    if (!data.name.trim()) throw new UserFacingError('Give this client a name.');
    try {
      return toApiClient((await clientsApi.update(id, data.name.trim())).data);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      return toClient(await projectsApi.rename(id, data.name.trim()));
    }
  },

  deleteClient: async (id: string): Promise<void> => {
    try {
      await clientsApi.remove(id);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      await projectsApi.remove(id);
    }
  },
};
