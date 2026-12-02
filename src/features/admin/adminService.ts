import { apiRequest, buildQuery, type ApiEnvelope } from '../../services/apiClient';
import type { Organization } from '../client/services/organizationsService';

export type AdminRow = Record<string, unknown>;
export interface Heartbeat {
  id: string;
  monitor_id: string;
  status: string;
  response_time_ms: number | null;
  message: string | null;
  checked_at: string;
}
export interface CursorPage<T> {
  data: T[];
  next_before: string | null;
}
export interface HeartbeatPage {
  data: Heartbeat[];
  meta: { next_cursor: string | null };
}

const unwrap = <T,>(response: ApiEnvelope<T>): T => response.data;
const orgPath = (id: string, suffix = '') => `/v1/organizations/${encodeURIComponent(id)}${suffix}`;

export const adminService = {
  organizations: async () => unwrap(await apiRequest<ApiEnvelope<Organization[]>>('/v1/organizations')),
  organization: async (id: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow>>(orgPath(id))),
  members: async (id: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(orgPath(id, '/members'))),
  invitations: async (id: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(orgPath(id, '/invitations'))),
  projects: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(`/v1/projects${buildQuery({ organization_id: organizationId })}`)),
  project: async (projectId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow>>(`/v1/projects/${encodeURIComponent(projectId)}`)),
  monitors: async (organizationId: string, projectId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(`/v1/monitors${buildQuery({ organization_id: organizationId, project_id: projectId })}`)),
  heartbeats: (monitorId: string, params: { cursor?: string | null; limit?: number; status?: string; since?: string; until?: string } = {}) =>
    apiRequest<HeartbeatPage>(`/v1/monitors/${encodeURIComponent(monitorId)}/heartbeats${buildQuery(params)}`),
  dashboard: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow>>(`/v1/dashboard${buildQuery({ organization_id: organizationId, incident_limit: 10 })}`)),
  dashboardSummary: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow>>(`/v1/dashboard/summary${buildQuery({ organization_id: organizationId })}`)),
  openIncidents: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(`/v1/incidents${buildQuery({ organization_id: organizationId, status: 'active', limit: 100 })}`)),
  auditLogs: async (organizationId: string, params: { action?: string; target_id?: string; before?: string | null; limit: number }) =>
    apiRequest<CursorPage<AdminRow>>(`/v1/audit-logs${buildQuery({ organization_id: organizationId, ...params })}`),
  statusPages: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(`/v1/status-pages${buildQuery({ organization_id: organizationId })}`)),
  channels: async (organizationId: string) => unwrap(await apiRequest<ApiEnvelope<AdminRow[]>>(`/v1/notification-channels${buildQuery({ organization_id: organizationId })}`)),
};
