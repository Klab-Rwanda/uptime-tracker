import { requireOrganizationId } from '../../../services/organizationStore';
import {
  monitorsApi,
  paginate,
  projectsApi,
  type ApiHeartbeat,
  type ApiMonitor,
  type ApiMonitorBatchItem,
  type ApiProject,
  type MonitorStatus,
} from '../../../services/monitoringApi';
import type { CheckType, Platform, PlatformFilters, PlatformFormData, PlatformListResponse, PlatformStatus } from '../types/platform.types';

const toCheckType = (type: string): CheckType => (type === 'tcp' || type === 'dns' ? type : 'http');

const STATUS_FROM_API: Record<string, PlatformStatus> = {
  up: 'online',
  down: 'offline',
  pending: 'pending',
  paused: 'paused',
  maintenance: 'maintenance',
};

const STATUS_TO_API: Record<PlatformStatus, MonitorStatus> = {
  online: 'up',
  offline: 'down',
  pending: 'pending',
  paused: 'paused',
  maintenance: 'maintenance',
};

/** Applies a live `monitor.checked` event to a platform already on screen. */
export const applyCheckEvent = (platform: Platform, data: Record<string, unknown>): Platform => {
  const status = typeof data.status === 'string' ? STATUS_FROM_API[data.status] : undefined;
  return {
    ...platform,
    status: platform.isActive && status ? status : platform.status,
    lastChecked: typeof data.checked_at === 'string' ? data.checked_at : platform.lastChecked,
    responseTime:
      typeof data.response_time_ms === 'number' || data.response_time_ms === null
        ? (data.response_time_ms as number | null)
        : platform.responseTime,
  };
};

export const toPlatform = (
  monitor: ApiMonitor,
  projects: Map<string, string> = new Map(),
  latest: ApiHeartbeat | null = null,
): Platform => ({
  id: monitor.id,
  name: monitor.name,
  url: monitor.target,
  type: monitor.type,
  checkType: toCheckType(monitor.type),
  status: monitor.is_active ? STATUS_FROM_API[monitor.status] ?? 'pending' : 'paused',
  isActive: monitor.is_active,
  clientId: monitor.project_id ?? null,
  clientName: monitor.project_id ? projects.get(monitor.project_id) ?? null : null,
  monitoringInterval: monitor.interval_seconds,
  timeoutSeconds: monitor.timeout_seconds,
  retries: monitor.retries,
  retryIntervalSeconds: monitor.retry_interval_seconds,
  method: monitor.method ?? null,
  acceptedStatusCodes: monitor.accepted_status_codes ?? null,
  expectedKeyword: monitor.expected_keyword ?? null,
  notificationChannelIds: monitor.notification_channel_ids ?? [],
  lastChecked: latest?.checked_at ?? null,
  responseTime: latest?.response_time_ms ?? null,
  createdAt: monitor.created_at,
  updatedAt: monitor.updated_at,
});

const projectNameMap = (projects: ApiProject[]) => new Map(projects.map((p) => [p.id, p.name]));

/** Latest heartbeat for each monitor; failures for individual monitors are ignored. */
const fetchLatest = async (monitorIds: string[]) => {
  const results = await Promise.allSettled(monitorIds.map((id) => monitorsApi.latestHeartbeat(id)));
  const map = new Map<string, ApiHeartbeat | null>();
  results.forEach((result, index) => {
    map.set(monitorIds[index], result.status === 'fulfilled' ? result.value : null);
  });
  return map;
};

const monitorTypeFor = (data: PlatformFormData) => {
  if (data.checkType !== 'http') return data.checkType;
  return data.url.trim().toLowerCase().startsWith('https://') ? 'https' : 'http';
};

/** Empty input means the default, sent explicitly so an edit can reset earlier codes. */
export const DEFAULT_STATUS_CODES = [200];

export const parseStatusCodes = (value: string): number[] => {
  const codes = value
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  return codes.length ? codes : DEFAULT_STATUS_CODES;
};

/**
 * Fields shared by create and update. The API treats `null` as "unchanged" on
 * update, so cleared values are sent as an empty string / default list instead.
 */
const checkSettings = (data: PlatformFormData) => {
  const http = data.checkType === 'http';
  return {
    name: data.name.trim(),
    target: data.url.trim(),
    project_id: data.clientId,
    interval_seconds: data.monitoringInterval,
    timeout_seconds: data.timeoutSeconds,
    retries: data.retries,
    retry_interval_seconds: data.retryIntervalSeconds,
    notification_channel_ids: data.notificationChannelIds,
    method: http ? data.method : undefined,
    accepted_status_codes: http ? parseStatusCodes(data.acceptedStatusCodes) : null,
    expected_keyword: http ? data.expectedKeyword.trim() : null,
  };
};

export const platformService = {
  /** All monitors in the current organization, without heartbeat data (cheap). */
  listAll: async (): Promise<Platform[]> => {
    const organizationId = requireOrganizationId();
    const [monitors, projects] = await Promise.all([
      monitorsApi.list(organizationId),
      projectsApi.list(organizationId).catch(() => [] as ApiProject[]),
    ]);
    const names = projectNameMap(projects);
    return monitors.map((m) => toPlatform(m, names));
  },

  getPlatforms: async (filters: PlatformFilters = {}): Promise<PlatformListResponse> => {
    const organizationId = requireOrganizationId();
    const apiFilters: { project_id?: string; status?: string } = {};
    if (filters.clientId && filters.clientId !== 'none') apiFilters.project_id = filters.clientId;
    if (filters.status && filters.status !== 'paused') apiFilters.status = STATUS_TO_API[filters.status];

    const [monitors, projects] = await Promise.all([
      monitorsApi.list(organizationId, apiFilters),
      projectsApi.list(organizationId).catch(() => [] as ApiProject[]),
    ]);
    const names = projectNameMap(projects);

    const search = filters.search?.trim().toLowerCase();
    const filtered = monitors
      .map((m) => toPlatform(m, names))
      .filter((p) => (filters.status ? p.status === filters.status : true))
      .filter((p) => (filters.clientId === 'none' ? p.clientId === null : true))
      .filter((p) => (search ? p.name.toLowerCase().includes(search) || p.url.toLowerCase().includes(search) : true))
      .sort((a, b) => a.name.localeCompare(b.name));

    const page = paginate(filtered, filters.page, filters.limit);
    const latest = await fetchLatest(page.data.map((p) => p.id));
    return {
      ...page,
      data: page.data.map((p) => {
        const hb = latest.get(p.id);
        return hb ? { ...p, lastChecked: hb.checked_at, responseTime: hb.response_time_ms } : p;
      }),
    };
  },

  getPlatformById: async (id: string): Promise<Platform> => {
    const monitor = await monitorsApi.get(id);
    const [projects, latest] = await Promise.all([
      projectsApi.list(monitor.organization_id).catch(() => [] as ApiProject[]),
      monitorsApi.latestHeartbeat(id).catch(() => null),
    ]);
    return toPlatform(monitor, projectNameMap(projects), latest);
  },

  createPlatform: async (data: PlatformFormData): Promise<Platform> => {
    const organizationId = requireOrganizationId();
    const monitor = await monitorsApi.create({
      organization_id: organizationId,
      type: monitorTypeFor(data),
      ...checkSettings(data),
    });
    return toPlatform(monitor);
  },

  createBatch: async (projectId: string, monitors: ApiMonitorBatchItem[]): Promise<Platform[]> => {
    const organizationId = requireOrganizationId();
    const created = await monitorsApi.createBatch({
      organization_id: organizationId,
      project_id: projectId,
      monitors,
    });
    const projects = await projectsApi.list(organizationId).catch(() => [] as ApiProject[]);
    return created.map((monitor) => toPlatform(monitor, projectNameMap(projects)));
  },

  updatePlatform: async (id: string, data: PlatformFormData): Promise<Platform> => {
    const monitor = await monitorsApi.update(id, checkSettings(data));
    return toPlatform(monitor);
  },

  deletePlatform: (id: string) => monitorsApi.remove(id),

  pausePlatform: (id: string) => monitorsApi.pause(id),

  resumePlatform: (id: string) => monitorsApi.resume(id),

  /** Runs an on-demand check and returns a short human-readable result. */
  testPlatform: async (id: string): Promise<{ ok: boolean; message: string }> => {
    const result = await monitorsApi.test(id);
    const ok = result.status === 'up';
    return { ok, message: result.message || (ok ? 'The platform responded successfully.' : 'The platform did not respond as expected.') };
  },
};
