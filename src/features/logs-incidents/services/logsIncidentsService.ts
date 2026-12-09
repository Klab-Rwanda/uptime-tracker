import { requireOrganizationId } from '../../../services/organizationStore';
import {
  incidentsApi,
  logsApi,
  monitorsApi,
  paginate,
  type ApiHeartbeat,
  type ApiIncident,
  type ApiIncidentDetail,
  type ApiLogRecord,
  type ApiMonitor,
} from '../../../services/monitoringApi';
import { isMissingEndpoint } from '../../../services/apiClient';
import type {
  Incident,
  IncidentDetail,
  IncidentFilters,
  IncidentListResponse,
  IncidentStatus,
  Log,
  LogFilters,
  LogLevel,
  LogListResponse,
} from '../types/logsIncidents.types';

const MAX_MONITORS_IN_FEED = 25;
const CHECKS_PER_MONITOR = 50;

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const startOfDay = (date: string) => new Date(`${date}T00:00:00`).toISOString();
const endOfDay = (date: string) => new Date(`${date}T23:59:59.999`).toISOString();

const inDateRange = (iso: string, startDate?: string, endDate?: string) => {
  const t = new Date(iso).getTime();
  if (startDate && t < new Date(startOfDay(startDate)).getTime()) return false;
  if (endDate && t > new Date(endOfDay(endDate)).getTime()) return false;
  return true;
};

const monitorNames = (monitors: ApiMonitor[]) => new Map(monitors.map((m) => [m.id, m.name]));

const levelFor = (status: string): LogLevel => (status === 'down' ? 'ERROR' : status === 'up' ? 'INFO' : 'WARNING');

const normalizeLevel = (value: string): LogLevel => {
  const upper = value.toUpperCase();
  if (upper === 'ERROR' || upper === 'CRITICAL' || upper === 'DOWN') return 'ERROR';
  if (upper === 'WARNING' || upper === 'WARN' || upper === 'PENDING') return 'WARNING';
  return 'INFO';
};

const defaultMessage = (hb: ApiHeartbeat) => {
  if (hb.status === 'up') {
    return hb.response_time_ms !== null ? `Responded in ${hb.response_time_ms} ms` : 'Responded successfully';
  }
  if (hb.status === 'down') return 'Check failed';
  return 'Waiting for result';
};

const toLog = (hb: ApiHeartbeat, names: Map<string, string>): Log => ({
  id: hb.id,
  timestamp: hb.checked_at,
  platformId: hb.monitor_id,
  platformName: names.get(hb.monitor_id) ?? null,
  level: levelFor(hb.status),
  result: hb.status === 'up' || hb.status === 'down' ? hb.status : 'pending',
  message: hb.message?.trim() || defaultMessage(hb),
  responseTime: hb.response_time_ms,
});

const toApiLog = (item: ApiLogRecord): Log => {
  const status = item.status ?? item.result ?? 'pending';
  return {
    id: item.id,
    timestamp: item.timestamp ?? item.created_at ?? new Date().toISOString(),
    platformId: item.monitor_id ?? item.platform_id ?? '',
    platformName: item.monitor_name ?? item.platform_name ?? null,
    level: item.level ? normalizeLevel(item.level) : levelFor(status),
    result: status === 'up' || status === 'down' || status === 'pending' ? status : 'pending',
    message: item.message ?? 'Check completed',
    responseTime: item.response_time_ms ?? null,
  };
};

const extractLogs = (payload: unknown): ApiLogRecord[] => {
  const data = isObj(payload) && 'data' in payload ? payload.data : payload;
  const list = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.items) ? data.items : [];
  return list.filter((item): item is ApiLogRecord => isObj(item) && typeof item.id === 'string');
};

const fetchChecks = async (
  monitorIds: string[],
  params: { since?: string; until?: string; status?: string; limit: number },
) => {
  const results = await Promise.allSettled(monitorIds.map((id) => monitorsApi.heartbeats(id, params)));
  const failures = results.filter((r) => r.status === 'rejected');
  if (failures.length === results.length && results.length > 0) {
    throw (failures[0] as PromiseRejectedResult).reason;
  }
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value.data : []));
};

const STATUS_FOR_LEVEL: Record<LogLevel, string> = { INFO: 'up', ERROR: 'down', WARNING: 'pending' };

export const logsService = {
  getLogs: async (filters: LogFilters = {}): Promise<LogListResponse> => {
    const search = filters.search?.trim().toLowerCase();
    try {
      const organizationId = requireOrganizationId();
      const payload = await logsApi.list(organizationId, {
        monitor_id: filters.platformId ?? null,
        level: filters.level ?? null,
        q: filters.search ?? null,
        since: filters.startDate ? startOfDay(filters.startDate) : null,
        until: filters.endDate ? endOfDay(filters.endDate) : null,
        limit: 200,
      });
      const logs = extractLogs(payload)
        .map(toApiLog)
        .filter((log) => (search ? `${log.message} ${log.platformName ?? ''}`.toLowerCase().includes(search) : true))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return paginate(logs, filters.page, filters.limit);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const organizationId = requireOrganizationId();
      const monitors = await monitorsApi.list(organizationId);
      const names = monitorNames(monitors);

      const targets = filters.platformId
        ? monitors.filter((m) => m.id === filters.platformId)
        : monitors.slice(0, MAX_MONITORS_IN_FEED);

      const checks = await fetchChecks(
        targets.map((m) => m.id),
        {
          since: filters.startDate ? startOfDay(filters.startDate) : undefined,
          until: filters.endDate ? endOfDay(filters.endDate) : undefined,
          status: filters.level ? STATUS_FOR_LEVEL[filters.level] : undefined,
          limit: filters.platformId ? 200 : CHECKS_PER_MONITOR,
        },
      );

      const logs = checks
        .map((hb) => toLog(hb, names))
        .filter((log) => (search ? `${log.message} ${log.platformName ?? ''}`.toLowerCase().includes(search) : true))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      return paginate(logs, filters.page, filters.limit);
    }
  },

  getLogsForPlatform: async (platformId: string, since?: string, until?: string, platformName?: string | null) => {
    try {
      const organizationId = requireOrganizationId();
      const payload = await logsApi.list(organizationId, {
        monitor_id: platformId,
        since: since ?? null,
        until: until ?? null,
        limit: 100,
      });
      return extractLogs(payload)
        .map(toApiLog)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const response = await monitorsApi.heartbeats(platformId, { since, until, limit: 50 });
      const names = new Map(platformName ? [[platformId, platformName]] : []);
      return response.data
        .map((hb) => toLog(hb, names))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
  },
};

const normalizeStatus = (status: string): IncidentStatus =>
  status === 'resolved' ? 'resolved' : status === 'acknowledged' ? 'acknowledged' : 'open';

export const toIncident = (incident: ApiIncident, names: Map<string, string> = new Map()): Incident => {
  const start = new Date(incident.started_at).getTime();
  const end = incident.resolved_at ? new Date(incident.resolved_at).getTime() : Date.now();
  return {
    id: incident.id,
    title: incident.title,
    cause: incident.cause,
    platformId: incident.monitor_id,
    projectId: incident.project_id ?? null,
    platformName: incident.monitor_id ? names.get(incident.monitor_id) ?? null : null,
    status: normalizeStatus(incident.status),
    startTime: incident.started_at,
    acknowledgedTime: incident.acknowledged_at,
    recoveryTime: incident.resolved_at,
    duration: Number.isNaN(start) ? 0 : Math.max(0, Math.round((end - start) / 1000)),
    createdAt: incident.created_at,
    updatedAt: incident.updated_at,
  };
};

const toIncidentDetail = (incident: ApiIncidentDetail, name: string | null): IncidentDetail => ({
  ...toIncident(incident, new Map(name && incident.monitor_id ? [[incident.monitor_id, name]] : [])),
  timeline: [...(incident.timeline ?? [])]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((event) => ({ id: event.id, type: event.type, message: event.message, createdAt: event.created_at })),
});

/** Every incident in the organization, newest first, with platform names. */
export const listAllIncidents = async (filters: { status?: IncidentStatus; platformId?: string } = {}) => {
  const organizationId = requireOrganizationId();
  const [incidents, monitors] = await Promise.all([
    incidentsApi.list(organizationId, { status: filters.status, monitor_id: filters.platformId, limit: 100 }),
    monitorsApi.list(organizationId).catch(() => [] as ApiMonitor[]),
  ]);
  const names = monitorNames(monitors);
  return incidents
    .map((i) => toIncident(i, names))
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
};

const lookupPlatformName = async (monitorId: string) => {
  try {
    return (await monitorsApi.get(monitorId)).name;
  } catch {
    return null;
  }
};

export const incidentsService = {
  getActiveIncidents: async (organizationId: string): Promise<Incident[]> => {
    const [incidents, monitors] = await Promise.all([
      incidentsApi.list(organizationId, { status: 'active', limit: 50 }),
      monitorsApi.list(organizationId).catch(() => [] as ApiMonitor[]),
    ]);
    const names = monitorNames(monitors);
    return incidents.map((incident) => toIncident(incident, names));
  },

  getIncidents: async (filters: IncidentFilters = {}): Promise<IncidentListResponse> => {
    const all = await listAllIncidents({ status: filters.status, platformId: filters.platformId });
    const search = filters.search?.trim().toLowerCase();
    const filtered = all
      .filter((i) => inDateRange(i.startTime, filters.startDate, filters.endDate))
      .filter((i) =>
        search ? `${i.title} ${i.cause ?? ''} ${i.platformName ?? ''}`.toLowerCase().includes(search) : true,
      );
    return paginate(filtered, filters.page, filters.limit);
  },

  getIncidentById: async (id: string): Promise<IncidentDetail> => {
    const incident = await incidentsApi.get(id);
    return toIncidentDetail(incident, incident.monitor_id ? await lookupPlatformName(incident.monitor_id) : null);
  },

  acknowledgeIncident: async (id: string) => {
    await incidentsApi.acknowledge(id);
  },

  resolveIncident: async (id: string) => {
    await incidentsApi.resolve(id);
  },

  addNote: async (id: string, note: string) => {
    await incidentsApi.addNote(id, note.trim());
  },
};
