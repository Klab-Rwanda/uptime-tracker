import { requireOrganizationId } from '../../../services/organizationStore';
import {
  dashboardApi,
  paginate,
  projectsApi,
  type ApiProject,
  type ApiProjectSummary,
} from '../../../services/monitoringApi';
import type { Client, ClientFilters, ClientFormData, ClientListResponse } from '../types/client.types';

const toClient = (project: ApiProject, summary?: ApiProjectSummary): Client => ({
  id: project.id,
  name: project.name,
  createdAt: project.created_at ?? null,
  updatedAt: project.updated_at ?? null,
  platformCount: summary?.total_monitors ?? 0,
  onlineCount: summary?.status_counts.up ?? 0,
  offlineCount: summary?.status_counts.down ?? 0,
});

const loadSummaries = async (organizationId: string) => {
  try {
    const dashboard = await dashboardApi.get(organizationId, 1);
    return new Map(dashboard.projects.map((p) => [p.id, p]));
  } catch {
    // Counts are a nice-to-have; the list still works without them.
    return new Map<string, ApiProjectSummary>();
  }
};

export const clientService = {
  listAll: async (): Promise<Client[]> => {
    const organizationId = requireOrganizationId();
    const projects = await projectsApi.list(organizationId);
    return projects.map((p) => toClient(p)).sort((a, b) => a.name.localeCompare(b.name));
  },

  getClients: async (filters: ClientFilters = {}): Promise<ClientListResponse> => {
    const organizationId = requireOrganizationId();
    const [projects, summaries] = await Promise.all([projectsApi.list(organizationId), loadSummaries(organizationId)]);
    const search = filters.search?.trim().toLowerCase();
    const clients = projects
      .map((p) => toClient(p, summaries.get(p.id)))
      .filter((c) => (search ? c.name.toLowerCase().includes(search) : true))
      .sort((a, b) => a.name.localeCompare(b.name));
    return paginate(clients, filters.page, filters.limit);
  },

  getClientById: async (id: string): Promise<Client> => {
    const project = await projectsApi.get(id);
    const summaries = await loadSummaries(project.organization_id);
    return toClient(project, summaries.get(project.id));
  },

  createClient: async (data: ClientFormData): Promise<Client> => {
    const organizationId = requireOrganizationId();
    return toClient(await projectsApi.create(organizationId, data.name.trim()));
  },

  updateClient: async (id: string, data: ClientFormData): Promise<Client> =>
    toClient(await projectsApi.rename(id, data.name.trim())),

  deleteClient: (id: string) => projectsApi.remove(id),
};
