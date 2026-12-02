/**
 * Thin, typed wrappers around the backend monitoring endpoints.
 * Feature services adapt these raw shapes into UI models.
 */
import { apiRequest, buildQuery, type ApiEnvelope } from './apiClient';

const enc = encodeURIComponent;

/* ----------------------------------- Types ----------------------------------- */

export type MonitorStatus = 'up' | 'down' | 'pending' | 'paused' | 'maintenance';
export type MonitorType = 'http' | 'https' | 'tcp' | 'dns' | 'push';

export interface ApiMonitor {
  id: string;
  organization_id: string;
  project_id?: string | null;
  name: string;
  type: MonitorType | string;
  target: string;
  method?: string | null;
  status: MonitorStatus | string;
  interval_seconds: number;
  timeout_seconds: number;
  retries: number;
  retry_interval_seconds: number;
  accepted_status_codes?: number[] | null;
  expected_keyword?: string | null;
  notification_channel_ids?: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiMonitorCreate {
  organization_id: string;
  project_id?: string | null;
  name: string;
  type: MonitorType;
  target: string;
  method?: string;
  interval_seconds?: number;
  timeout_seconds?: number;
  accepted_status_codes?: number[];
  retries?: number;
  retry_interval_seconds?: number;
  expected_keyword?: string | null;
  notification_channel_ids?: string[];
}

export type ApiMonitorUpdate = Partial<Omit<ApiMonitorCreate, 'organization_id' | 'type'>> & { active?: boolean };

export interface ApiHeartbeat {
  id: string;
  monitor_id: string;
  status: 'up' | 'down' | 'pending' | string;
  response_time_ms: number | null;
  message: string | null;
  checked_at: string;
}

export interface ApiProject {
  id: string;
  organization_id: string;
  name: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ApiStatusCounts {
  up?: number;
  down?: number;
  pending?: number;
  paused?: number;
  maintenance?: number;
}

export interface ApiProjectSummary {
  id: string;
  name: string;
  total_monitors: number;
  status_counts: ApiStatusCounts;
}

export interface ApiDashboard {
  organization_id: string;
  total_monitors: number;
  status_counts: ApiStatusCounts;
  total_projects: number;
  projects: ApiProjectSummary[];
  monitors: Array<{
    id: string;
    name: string;
    type: string;
    target: string;
    status: string;
    is_active: boolean;
    last_checked_at?: string | null;
  }>;
  recent_incidents: Array<{ id: string; monitor_id: string; status: string; title: string; started_at: string }>;
}

export type IncidentApiStatus = 'open' | 'acknowledged' | 'resolved';

export interface ApiIncident {
  id: string;
  organization_id: string;
  monitor_id: string;
  status: IncidentApiStatus | string;
  title: string;
  cause: string | null;
  started_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiIncidentEvent {
  id: string;
  type: string;
  message: string | null;
  actor_user_id: string | null;
  created_at: string;
}

export interface ApiIncidentDetail extends ApiIncident {
  timeline: ApiIncidentEvent[];
}

export type ChannelType = 'email' | 'slack' | 'webhook';

export interface ApiChannel {
  id: string;
  organization_id: string;
  name: string;
  type: ChannelType | string;
  config_summary: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  signing_secret?: string | null;
}

export interface ApiChannelTest {
  status: 'sent' | 'failed';
  detail: string | null;
  sent_at: string;
}

/* --------------------------------- Endpoints --------------------------------- */

export const monitorsApi = {
  list: async (organizationId: string, filters: { project_id?: string; status?: string } = {}) =>
    (await apiRequest<ApiEnvelope<ApiMonitor[]>>(`/v1/monitors${buildQuery({ organization_id: organizationId, ...filters })}`)).data,
  get: async (id: string) => (await apiRequest<ApiEnvelope<ApiMonitor>>(`/v1/monitors/${enc(id)}`)).data,
  create: async (body: ApiMonitorCreate) =>
    (await apiRequest<ApiEnvelope<ApiMonitor>>('/v1/monitors', { method: 'POST', body })).data,
  update: async (id: string, body: ApiMonitorUpdate) =>
    (await apiRequest<ApiEnvelope<ApiMonitor>>(`/v1/monitors/${enc(id)}`, { method: 'PATCH', body })).data,
  remove: async (id: string) => {
    await apiRequest(`/v1/monitors/${enc(id)}`, { method: 'DELETE' });
  },
  pause: async (id: string) =>
    (await apiRequest<ApiEnvelope<{ id: string; status: string; is_active: boolean }>>(`/v1/monitors/${enc(id)}/pause`, { method: 'POST' })).data,
  resume: async (id: string) =>
    (await apiRequest<ApiEnvelope<{ id: string; status: string; is_active: boolean }>>(`/v1/monitors/${enc(id)}/resume`, { method: 'POST' })).data,
  test: async (id: string) =>
    (await apiRequest<ApiEnvelope<{ monitor_id: string; status: string; message: string }>>(`/v1/monitors/${enc(id)}/test`, { method: 'POST' })).data,
  heartbeats: async (
    id: string,
    params: { status?: string; since?: string; until?: string; limit?: number; cursor?: string } = {},
  ) =>
    apiRequest<{ data: ApiHeartbeat[]; meta: { next_cursor: string | null } }>(
      `/v1/monitors/${enc(id)}/heartbeats${buildQuery(params)}`,
    ),
  latestHeartbeat: async (id: string): Promise<ApiHeartbeat | null> => {
    const response = await apiRequest<ApiEnvelope<ApiHeartbeat | null>>(`/v1/monitors/${enc(id)}/heartbeats/latest`);
    return response?.data ?? null;
  },
};

export const projectsApi = {
  list: async (organizationId: string) =>
    (await apiRequest<ApiEnvelope<ApiProject[]>>(`/v1/projects${buildQuery({ organization_id: organizationId })}`)).data,
  get: async (id: string) => (await apiRequest<ApiEnvelope<ApiProject>>(`/v1/projects/${enc(id)}`)).data,
  create: async (organizationId: string, name: string) =>
    (await apiRequest<ApiEnvelope<ApiProject>>('/v1/projects', { method: 'POST', body: { organization_id: organizationId, name } })).data,
  rename: async (id: string, name: string) =>
    (await apiRequest<ApiEnvelope<ApiProject>>(`/v1/projects/${enc(id)}`, { method: 'PATCH', body: { name } })).data,
  remove: async (id: string) => {
    await apiRequest(`/v1/projects/${enc(id)}`, { method: 'DELETE' });
  },
};

export const dashboardApi = {
  get: async (organizationId: string, incidentLimit = 10) =>
    (await apiRequest<ApiEnvelope<ApiDashboard>>(
      `/v1/dashboard${buildQuery({ organization_id: organizationId, incident_limit: incidentLimit })}`,
    )).data,
};

export const incidentsApi = {
  list: async (organizationId: string, filters: { status?: string; monitor_id?: string; limit?: number } = {}) =>
    (await apiRequest<ApiEnvelope<ApiIncident[]>>(
      `/v1/incidents${buildQuery({ organization_id: organizationId, limit: 100, ...filters })}`,
    )).data,
  get: async (id: string) => (await apiRequest<ApiEnvelope<ApiIncidentDetail>>(`/v1/incidents/${enc(id)}`)).data,
  acknowledge: async (id: string) =>
    (await apiRequest<ApiEnvelope<ApiIncident>>(`/v1/incidents/${enc(id)}/acknowledge`, { method: 'POST' })).data,
  resolve: async (id: string) =>
    (await apiRequest<ApiEnvelope<ApiIncident>>(`/v1/incidents/${enc(id)}/resolve`, { method: 'POST' })).data,
  addNote: async (id: string, note: string) =>
    (await apiRequest<ApiEnvelope<ApiIncidentEvent>>(`/v1/incidents/${enc(id)}/notes`, { method: 'POST', body: { note } })).data,
};

export const channelsApi = {
  list: async (organizationId: string) =>
    (await apiRequest<ApiEnvelope<ApiChannel[]>>(`/v1/notification-channels${buildQuery({ organization_id: organizationId })}`)).data,
  create: async (body: { organization_id: string; name: string; type: ChannelType; config: Record<string, unknown> }) =>
    (await apiRequest<ApiEnvelope<ApiChannel>>('/v1/notification-channels', { method: 'POST', body })).data,
  update: async (id: string, body: { name?: string; config?: Record<string, unknown> }) =>
    (await apiRequest<ApiEnvelope<ApiChannel>>(`/v1/notification-channels/${enc(id)}`, { method: 'PATCH', body })).data,
  remove: async (id: string) => {
    await apiRequest(`/v1/notification-channels/${enc(id)}`, { method: 'DELETE' });
  },
  test: async (id: string) =>
    (await apiRequest<ApiEnvelope<ApiChannelTest>>(`/v1/notification-channels/${enc(id)}/test`, { method: 'POST' })).data,
};

/** Paginate an in-memory list (the backend returns full lists). */
export const paginate = <T,>(items: T[], page = 1, limit = 10) => {
  const safeLimit = Math.max(1, limit);
  const totalPages = Math.max(1, Math.ceil(items.length / safeLimit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    data: items.slice((safePage - 1) * safeLimit, safePage * safeLimit),
    total: items.length,
    page: safePage,
    limit: safeLimit,
  };
};
