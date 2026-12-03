/**
 * Typed wrappers for the platform-wide `/v1/admin` API (docs tag: "platform admin").
 * The backend answers 404 to anyone who isn't a super admin, on every endpoint.
 */
import { apiRequest, buildQuery, type ApiEnvelope } from './apiClient';

const enc = encodeURIComponent;

export interface PlatformStats {
  organizations: number;
  suspended_organizations: number;
  users: number;
  active_users: number;
  monitors: number;
  active_monitors: number;
  checks_last_24h: number;
  open_incidents: number;
  new_organizations_last_7d: number;
  new_users_last_7d: number;
}

export interface SystemHealth {
  database: string;
  redis: string;
  last_check_at: string | null;
  checks_last_5m: number;
  overdue_monitors: number;
  alerts: Record<string, number>;
  failed_alerts_last_24h: number;
  workers_in_api: boolean;
}

export interface AdminOrganization {
  id: string;
  name: string;
  slug: string | null;
  owner_email: string | null;
  members: number;
  monitors: number;
  open_incidents: number;
  suspended: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
}

export interface AdminMember {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  joined_at: string;
}

export interface AdminOrganizationDetail extends AdminOrganization {
  member_list: AdminMember[];
  monitor_list: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    is_active: boolean;
    last_checked_at: string | null;
  }>;
  recent_incidents: Array<{
    id: string;
    monitor_id: string;
    title: string;
    status: string;
    started_at: string;
    resolved_at: string | null;
  }>;
  alerts: Record<string, number>;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  is_email_verified: boolean;
  is_superuser: boolean;
  organizations: number;
  last_login_at: string | null;
  created_at: string;
}

export interface AdminUserDetail extends AdminUser {
  memberships: Array<{ organization_id: string; name: string; role: string; suspended: boolean }>;
}

export interface AdminAction {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  request_id: string | null;
  created_at: string;
}

export type ChecksPeriod = '24h' | '7d';
export type IncidentsPeriod = '7d' | '30d' | '90d';

/** One hour. Every hour in the period is present; empty ones are 0. */
export interface ChecksPoint {
  start: string;
  end: string;
  checks: number;
  failed: number;
}

/** One UTC day. Every day in the period is present; empty ones are 0. */
export interface IncidentsPoint {
  start: string;
  end: string;
  opened: number;
  resolved: number;
}

/** Roles a super admin can assign. Ownership moves through transferOwnership. */
export type AssignableRole = 'admin' | 'editor' | 'viewer';

export interface Page<T> {
  data: T[];
  meta: { total: number; limit: number; offset: number };
}

interface ListParams {
  q?: string;
  limit: number;
  offset: number;
}

const data = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> =>
  (await apiRequest<ApiEnvelope<T>>(`/v1/admin${path}`, { method, body })).data;

const org = (id: string, suffix = '') => `/organizations/${enc(id)}${suffix}`;
const user = (id: string) => `/users/${enc(id)}`;

export const superAdminApi = {
  stats: () => data<PlatformStats>('/stats'),
  health: () => data<SystemHealth>('/health'),
  checksChart: (period: ChecksPeriod) => data<{ period: ChecksPeriod; points: ChecksPoint[] }>(`/charts/checks${buildQuery({ period })}`),
  incidentsChart: (period: IncidentsPeriod) =>
    data<{ period: IncidentsPeriod; points: IncidentsPoint[] }>(`/charts/incidents${buildQuery({ period })}`),

  organizations: (params: ListParams & { suspended?: boolean }) =>
    apiRequest<Page<AdminOrganization>>(`/v1/admin/organizations${buildQuery({ ...params })}`),
  organization: (id: string) => data<AdminOrganizationDetail>(org(id)),
  createOrganization: (body: { name: string; slug?: string; owner_email: string }) =>
    data<AdminOrganizationDetail>('/organizations', 'POST', body),
  updateOrganization: (id: string, body: { name?: string; slug?: string }) =>
    data<AdminOrganizationDetail>(org(id), 'PATCH', body),
  /** `confirm` must be the organization's exact name; the backend checks it too. */
  deleteOrganization: async (id: string, confirm: string) => {
    await apiRequest(`/v1/admin${org(id)}${buildQuery({ confirm })}`, { method: 'DELETE' });
  },
  suspend: (id: string, reason: string) => data<AdminOrganizationDetail>(org(id, '/suspend'), 'POST', { reason }),
  unsuspend: (id: string) => data<AdminOrganizationDetail>(org(id, '/unsuspend'), 'POST'),

  addMember: (id: string, email: string, role: AssignableRole) =>
    data<AdminOrganizationDetail>(org(id, '/members'), 'POST', { email, role }),
  changeRole: (id: string, userId: string, role: AssignableRole) =>
    data<AdminOrganizationDetail>(org(id, `/members/${enc(userId)}`), 'PATCH', { role }),
  removeMember: (id: string, userId: string) =>
    data<AdminOrganizationDetail>(org(id, `/members/${enc(userId)}`), 'DELETE'),
  transferOwnership: (id: string, userId: string) =>
    data<AdminOrganizationDetail>(org(id, '/transfer-ownership'), 'POST', { user_id: userId }),

  users: (params: ListParams & { active?: boolean }) =>
    apiRequest<Page<AdminUser>>(`/v1/admin/users${buildQuery({ ...params })}`),
  user: (id: string) => data<AdminUserDetail>(user(id)),
  createUser: (body: { email: string; full_name: string; password: string; is_email_verified: boolean }) =>
    data<AdminUserDetail>('/users', 'POST', body),
  updateUser: (id: string, body: { full_name?: string; is_active?: boolean; is_email_verified?: boolean }) =>
    data<AdminUserDetail>(user(id), 'PATCH', body),
  deleteUser: async (id: string) => {
    await apiRequest(`/v1/admin${user(id)}`, { method: 'DELETE' });
  },

  actions: (params: { before?: string; limit: number }) =>
    apiRequest<{ data: AdminAction[]; next_before: string | null }>(`/v1/admin/actions${buildQuery(params)}`),
};
