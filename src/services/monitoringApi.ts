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
  push_token?: string | null;
  push_path?: string | null;
  heartbeat_url?: string | null;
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
  retries?: number;
  retry_interval_seconds?: number;
  accepted_status_codes?: number[] | null;
  expected_keyword?: string | null;
  notification_channel_ids?: string[];
}

export type ApiMonitorBatchItem = {
  type: MonitorType | 'sdk';
  name?: string | null;
  target?: string;
  port?: number | null;
  api_key_id?: string | null;
  interval_seconds?: number;
  timeout_seconds?: number;
  retries?: number;
  retry_interval_seconds?: number;
  method?: string | null;
  accepted_status_codes?: number[] | null;
  expected_keyword?: string | null;
  notification_channel_ids?: string[] | null;
};

export interface ApiMonitorBatchCreate {
  organization_id: string;
  project_id: string;
  monitors: ApiMonitorBatchItem[];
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
  url?: string | null;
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
  monitor_id: string | null;
  project_id?: string | null;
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
  createBatch: async (body: ApiMonitorBatchCreate) =>
    (await apiRequest<ApiEnvelope<ApiMonitor[]>>('/v1/monitors/batch', { method: 'POST', body })).data,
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
  create: async (organizationId: string, name: string, url: string) =>
    (await apiRequest<ApiEnvelope<ApiProject>>('/v1/projects', { method: 'POST', body: { organization_id: organizationId, name, url } })).data,
  rename: async (id: string, name: string, url: string) =>
    (await apiRequest<ApiEnvelope<ApiProject>>(`/v1/projects/${enc(id)}`, { method: 'PATCH', body: { name, url } })).data,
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

/* ------------------------------- Status pages ------------------------------- */

export interface ApiStatusPageGroup {
  name: string;
  monitor_ids: string[];
}

export interface ApiStatusPage {
  id: string;
  organization_id: string;
  title: string;
  slug: string;
  custom_domain: string | null;
  url: string;
  groups: ApiStatusPageGroup[];
  created_at: string;
  updated_at: string;
}

export interface ApiStatusPageInput {
  title: string;
  slug: string;
  custom_domain?: string | null;
  groups: ApiStatusPageGroup[];
}

export interface ApiPublicStatusPage {
  title: string;
  overall_status: string;
  groups: Array<{ name: string; status: string; monitors: Array<{ name: string; status: string }> }>;
  active_incidents: Array<{ title: string; status: string; started_at: string }>;
  maintenance: Array<{ name: string; status: string; starts_at: string; ends_at: string; monitors: string[] }>;
  incident_history: Array<{ title: string; started_at: string; resolved_at: string; duration_seconds: number }>;
  generated_at: string;
}

export const statusPagesApi = {
  list: async (organizationId: string) =>
    (await apiRequest<ApiEnvelope<ApiStatusPage[]>>(`/v1/status-pages${buildQuery({ organization_id: organizationId })}`)).data,
  get: async (id: string) => (await apiRequest<ApiEnvelope<ApiStatusPage>>(`/v1/status-pages/${enc(id)}`)).data,
  create: async (organizationId: string, body: ApiStatusPageInput) =>
    (await apiRequest<ApiEnvelope<ApiStatusPage>>('/v1/status-pages', {
      method: 'POST',
      body: { organization_id: organizationId, ...body },
    })).data,
  update: async (id: string, body: Partial<ApiStatusPageInput>) =>
    (await apiRequest<ApiEnvelope<ApiStatusPage>>(`/v1/status-pages/${enc(id)}`, { method: 'PATCH', body })).data,
  remove: async (id: string) => {
    await apiRequest(`/v1/status-pages/${enc(id)}`, { method: 'DELETE' });
  },
  /** Public page: no sign-in required. */
  getPublic: async (slug: string) =>
    (await apiRequest<ApiEnvelope<ApiPublicStatusPage>>(`/status/${enc(slug)}`, { authenticated: false })).data,
};

/* ---------------------------- Maintenance windows ---------------------------- */

export type MaintenanceState = 'upcoming' | 'active' | 'past';

export interface ApiMaintenanceWindow {
  id: string;
  organization_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  state: MaintenanceState;
  monitor_ids: string[];
  suppress_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiMaintenanceInput {
  name: string;
  starts_at: string;
  ends_at: string;
  monitor_ids: string[];
  suppress_notifications: boolean;
}

export const maintenanceApi = {
  list: async (organizationId: string, state?: MaintenanceState) =>
    (await apiRequest<ApiEnvelope<ApiMaintenanceWindow[]>>(
      `/v1/maintenance-windows${buildQuery({ organization_id: organizationId, state, limit: 200 })}`,
    )).data,
  create: async (organizationId: string, body: ApiMaintenanceInput) =>
    (await apiRequest<ApiEnvelope<ApiMaintenanceWindow>>('/v1/maintenance-windows', {
      method: 'POST',
      body: { organization_id: organizationId, ...body },
    })).data,
  update: async (id: string, body: Partial<ApiMaintenanceInput>) =>
    (await apiRequest<ApiEnvelope<ApiMaintenanceWindow>>(`/v1/maintenance-windows/${enc(id)}`, { method: 'PATCH', body })).data,
  remove: async (id: string) => {
    await apiRequest(`/v1/maintenance-windows/${enc(id)}`, { method: 'DELETE' });
  },
};

/* --------------------------------- API keys --------------------------------- */

export const API_KEY_SCOPES = [
  'monitors:read',
  'monitors:write',
  'projects:read',
  'projects:write',
  'incidents:read',
  'incidents:write',
  'maintenance:read',
  'maintenance:write',
  'notification_channels:read',
  'notification_channels:write',
  'status_pages:read',
  'status_pages:write',
  'organizations:read',
  'audit_logs:read',
] as const;

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
}

export interface ApiKeyCreated {
  id: string;
  name: string;
  key: string;
  scopes: string[];
  created_at: string;
}

export const apiKeysApi = {
  list: async (organizationId: string) =>
    (await apiRequest<ApiEnvelope<ApiKey[]>>(`/v1/api-keys${buildQuery({ organization_id: organizationId })}`)).data,
  create: async (organizationId: string, name: string, scopes: string[]) =>
    (await apiRequest<ApiEnvelope<ApiKeyCreated>>('/v1/api-keys', {
      method: 'POST',
      body: { organization_id: organizationId, name, scopes },
    })).data,
  revoke: async (id: string) => {
    await apiRequest(`/v1/api-keys/${enc(id)}`, { method: 'DELETE' });
  },
};

/* -------------------------------- Audit logs -------------------------------- */

export interface ApiAuditLog {
  id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  actor: { user_id: string | null; email: string | null; api_key_id: string | null };
  details: Record<string, unknown>;
  request_id: string | null;
  created_at: string;
}

export const auditLogsApi = {
  list: async (organizationId: string, params: { action?: string; before?: string; limit?: number } = {}) =>
    apiRequest<{ data: ApiAuditLog[]; next_before: string | null }>(
      `/v1/audit-logs${buildQuery({ organization_id: organizationId, limit: 50, ...params })}`,
    ),
};

/* ------------------------------- Channel edits ------------------------------- */

export const channelSecretsApi = {
  rotateSecret: async (id: string) =>
    (await apiRequest<ApiEnvelope<ApiChannel>>(`/v1/notification-channels/${enc(id)}`, {
      method: 'PATCH',
      body: { rotate_secret: true },
    })).data,
};

/* ---------------------------------- Uptime ---------------------------------- */

export type UptimePeriod = '24h' | '7d' | '30d';

export interface UptimeTotals {
  /** null until the monitor has been checked in this period. */
  uptime_percent: number | null;
  checks: number;
  down: number;
  avg_response_time_ms: number | null;
}

export interface UptimeBucket extends UptimeTotals {
  start: string;
  end: string;
}

export interface MonitorUptime extends UptimeTotals {
  buckets: UptimeBucket[];
}

const toTotals = (value: Record<string, unknown>): UptimeTotals => ({
  uptime_percent: typeof value.uptime_percent === 'number' ? value.uptime_percent : null,
  checks: typeof value.checks === 'number' ? value.checks : 0,
  down: typeof value.down === 'number' ? value.down : 0,
  avg_response_time_ms: typeof value.avg_response_time_ms === 'number' ? value.avg_response_time_ms : null,
});

/**
 * The organization-wide response shape isn't documented, so accept the likely
 * forms: a list of `{monitor_id, ...totals}`, `{monitors: [...]}`, or an object
 * keyed by monitor id.
 */
const normalizeOrganizationUptime = (payload: unknown): Map<string, UptimeTotals> => {
  const result = new Map<string, UptimeTotals>();
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
  const data = isObj(payload) && 'data' in payload ? payload.data : payload;
  const list = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.monitors) ? data.monitors : null;

  if (list) {
    for (const item of list) {
      if (!isObj(item)) continue;
      const id = typeof item.monitor_id === 'string' ? item.monitor_id : typeof item.id === 'string' ? item.id : null;
      if (id) result.set(id, toTotals(item));
    }
  } else if (isObj(data)) {
    for (const [id, value] of Object.entries(data)) {
      if (isObj(value)) result.set(id, toTotals(value));
    }
  }
  return result;
};

export const uptimeApi = {
  forMonitor: async (monitorId: string, period: UptimePeriod): Promise<MonitorUptime> => {
    const response = await apiRequest<ApiEnvelope<Record<string, unknown>>>(
      `/v1/monitors/${enc(monitorId)}/uptime${buildQuery({ period })}`,
    );
    const d = response.data ?? {};
    const buckets = Array.isArray(d.buckets) ? (d.buckets as Record<string, unknown>[]) : [];
    return {
      ...toTotals(d),
      buckets: buckets.map((b) => ({ ...toTotals(b), start: String(b.start), end: String(b.end) })),
    };
  },
  forOrganization: async (organizationId: string, period: UptimePeriod): Promise<Map<string, UptimeTotals>> =>
    normalizeOrganizationUptime(
      await apiRequest<unknown>(`/v1/uptime${buildQuery({ organization_id: organizationId, period })}`),
    ),
};

export interface ApiNotification {
  id: string;
  title: string;
  message?: string | null;
  type?: string | null;
  status?: string | null;
  is_read?: boolean;
  read_at?: string | null;
  created_at?: string;
  timestamp?: string;
  monitor_id?: string | null;
  monitor_name?: string | null;
  platform_id?: string | null;
  platform_name?: string | null;
  project_id?: string | null;
  incident_id?: string | null;
  incident_title?: string | null;
}

export const notificationsApi = {
  list: (organizationId: string, params: Record<string, string | number | boolean | null | undefined>) =>
    apiRequest<unknown>(`/v1/notifications${buildQuery({ organization_id: organizationId, ...params })}`),
  get: (id: string) => apiRequest<ApiEnvelope<ApiNotification>>(`/v1/notifications/${enc(id)}`),
  markRead: (id: string) => apiRequest(`/v1/notifications/${enc(id)}/read`, { method: 'POST' }),
  markAllRead: (organizationId: string) =>
    apiRequest('/v1/notifications/read-all', { method: 'POST', body: { organization_id: organizationId } }),
};

export interface ApiNotificationPreferences {
  downtime?: boolean;
  recovery?: boolean;
  email?: boolean;
  slack?: boolean;
  webhook?: boolean;
}

export const notificationPreferencesApi = {
  get: () => apiRequest<unknown>('/v1/notification-preferences'),
  update: (body: ApiNotificationPreferences) =>
    apiRequest<unknown>('/v1/notification-preferences', { method: 'PATCH', body }),
};

export interface ApiClientRecord {
  id: string;
  organization_id?: string;
  name: string;
  url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  total_monitors?: number;
  status_counts?: ApiStatusCounts;
}

export const clientsApi = {
  list: (organizationId: string) =>
    apiRequest<unknown>(`/v1/clients${buildQuery({ organization_id: organizationId })}`),
  get: (id: string) => apiRequest<ApiEnvelope<ApiClientRecord>>(`/v1/clients/${enc(id)}`),
  create: (organizationId: string, name: string) =>
    apiRequest<ApiEnvelope<ApiClientRecord>>('/v1/clients', { method: 'POST', body: { organization_id: organizationId, name } }),
  update: (id: string, name: string) =>
    apiRequest<ApiEnvelope<ApiClientRecord>>(`/v1/clients/${enc(id)}`, { method: 'PATCH', body: { name } }),
  remove: (id: string) => apiRequest(`/v1/clients/${enc(id)}`, { method: 'DELETE' }),
};

export interface ApiLogRecord {
  id: string;
  timestamp?: string;
  created_at?: string;
  monitor_id?: string | null;
  platform_id?: string | null;
  monitor_name?: string | null;
  platform_name?: string | null;
  level?: string | null;
  severity?: string | null;
  status?: string | null;
  result?: string | null;
  message?: string | null;
  response_time_ms?: number | null;
}

export const logsApi = {
  list: (organizationId: string, params: Record<string, string | number | boolean | null | undefined>) =>
    apiRequest<unknown>(`/v1/logs${buildQuery({ organization_id: organizationId, ...params })}`),
};
