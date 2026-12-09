import { getActiveOrganizationId, requireOrganizationId } from '../../../services/organizationStore';
import {
  channelSecretsApi,
  channelsApi,
  notificationPreferencesApi,
  notificationsApi,
  paginate,
  type ApiChannel,
  type ApiNotification,
  type ApiNotificationPreferences,
  type ChannelType,
} from '../../../services/monitoringApi';
import { isMissingEndpoint, UserFacingError } from '../../../services/apiClient';
import { listAllIncidents } from '../../logs-incidents/services/logsIncidentsService';
import type { Incident } from '../../logs-incidents/types/logsIncidents.types';
import type {
  AlertPreferences,
  ChannelFormData,
  Notification,
  NotificationChannel,
  NotificationFilters,
  NotificationListResponse,
  NotificationType,
} from '../types/notifications.types';
import { DEFAULT_ALERT_PREFERENCES } from '../types/notifications.types';

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const readKey = () => `uptime_read_notifications:${getActiveOrganizationId() ?? 'none'}`;

const loadReadIds = (): Set<string> => {
  try {
    const raw = localStorage.getItem(readKey());
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
};

const saveReadIds = (ids: Set<string>) => {
  localStorage.setItem(readKey(), JSON.stringify([...ids].slice(-1000)));
};

const preferencesKey = () => `uptime_alert_preferences:${getActiveOrganizationId() ?? 'none'}`;

const loadLocalPreferences = (): AlertPreferences => {
  try {
    const raw = localStorage.getItem(preferencesKey());
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return toAlertPreferences(parsed);
  } catch {
    return { ...DEFAULT_ALERT_PREFERENCES };
  }
};

const saveLocalPreferences = (preferences: AlertPreferences) => {
  localStorage.setItem(preferencesKey(), JSON.stringify(preferences));
};

const toAlertPreferences = (value: unknown): AlertPreferences => {
  const source = isObj(value) && 'data' in value && isObj(value.data) ? value.data : value;
  if (!isObj(source)) return { ...DEFAULT_ALERT_PREFERENCES };
  const result = { ...DEFAULT_ALERT_PREFERENCES };
  for (const key of Object.keys(result) as (keyof AlertPreferences)[]) {
    if (typeof source[key] === 'boolean') result[key] = source[key] as boolean;
  }
  return result;
};

const platformLabel = (incident: Incident) => incident.platformName ?? (incident.projectId ? 'Project' : 'Service');

const toNotifications = (incident: Incident, readIds: Set<string>): Notification[] => {
  const base = {
    platformId: incident.platformId,
    projectId: incident.projectId,
    platformName: incident.platformName,
    incidentId: incident.id,
    incidentTitle: incident.title,
  };
  const items: Notification[] = [];

  const downId = `${incident.id}.down`;
  items.push({
    ...base,
    id: downId,
    type: 'downtime',
    title: `${platformLabel(incident)} is down`,
    message: incident.cause ? `${incident.title}. Cause: ${incident.cause}` : incident.title,
    status: readIds.has(downId) ? 'read' : 'unread',
    timestamp: incident.startTime,
  });

  if (incident.recoveryTime) {
    const upId = `${incident.id}.up`;
    items.push({
      ...base,
      id: upId,
      type: 'recovery',
      title: `${platformLabel(incident)} is back up`,
      message: `Recovered from: ${incident.title}`,
      status: readIds.has(upId) ? 'read' : 'unread',
      timestamp: incident.recoveryTime,
    });
  }
  return items;
};

const loadAllNotifications = async (platformId?: string) => {
  const incidents = await listAllIncidents({ platformId });
  const readIds = loadReadIds();
  return incidents
    .flatMap((incident) => toNotifications(incident, readIds))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

const extractNotifications = (payload: unknown): ApiNotification[] => {
  const data = isObj(payload) && 'data' in payload ? payload.data : payload;
  const list = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.items) ? data.items : [];
  return list.filter(
    (item): item is ApiNotification => isObj(item) && typeof item.id === 'string' && typeof item.title === 'string',
  );
};

const unreadCountFrom = (payload: unknown, items: ApiNotification[]): number => {
  const data = isObj(payload) && 'data' in payload ? payload.data : payload;
  if (isObj(data) && typeof data.unread === 'number') return data.unread;
  return items.filter((item) => !(item.is_read === true || Boolean(item.read_at) || item.status === 'read')).length;
};

const toNotification = (item: ApiNotification): Notification => {
  const type: NotificationType =
    item.type === 'recovery' || item.type === 'up' || item.type === 'resolved' ? 'recovery' : 'downtime';
  const read = item.is_read === true || Boolean(item.read_at) || item.status === 'read';
  return {
    id: item.id,
    title: item.title,
    message: item.message ?? '',
    platformId: item.monitor_id ?? item.platform_id ?? null,
    projectId: item.project_id ?? null,
    platformName: item.monitor_name ?? item.platform_name ?? null,
    incidentId: item.incident_id ?? '',
    incidentTitle: item.incident_title ?? item.title,
    type,
    status: read ? 'read' : 'unread',
    timestamp: item.timestamp ?? item.created_at ?? new Date().toISOString(),
  };
};

const loadApiNotifications = async (filters: NotificationFilters) => {
  const organizationId = requireOrganizationId();
  const payload = await notificationsApi.list(organizationId, {
    monitor_id: filters.platformId ?? null,
    type: filters.type ?? null,
    status: filters.status ?? null,
    q: filters.search ?? null,
    limit: filters.limit ?? 100,
  });
  const raw = extractNotifications(payload);
  return { items: raw.map(toNotification), unread: unreadCountFrom(payload, raw) };
};

const describeDestination = (channel: ApiChannel): string | null => {
  const summary = channel.config_summary ?? {};
  const preferredKeys = ['to', 'email', 'recipients', 'url', 'webhook_url', 'channel'];
  for (const key of preferredKeys) {
    const value = summary[key];
    if (typeof value === 'string' && value) return value;
    if (Array.isArray(value) && value.length) return value.join(', ');
  }
  const firstString = Object.values(summary).find((v) => typeof v === 'string' && v);
  return typeof firstString === 'string' ? firstString : null;
};

const toChannel = (channel: ApiChannel): NotificationChannel => ({
  id: channel.id,
  name: channel.name,
  type: channel.type,
  destination: describeDestination(channel),
  createdAt: channel.created_at,
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildConfig = (type: ChannelType, destination: string): Record<string, unknown> => {
  const value = destination.trim();
  if (type === 'email') {
    if (!EMAIL_PATTERN.test(value)) throw new UserFacingError('Enter a valid email address.');
    return { recipients: [value] };
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
  } catch {
    throw new UserFacingError(
      type === 'slack' ? 'Enter the Slack incoming webhook URL (https://hooks.slack.com/…).' : 'Enter a valid webhook URL.',
    );
  }
  return { webhook_url: value };
};

export const notificationsService = {
  getNotifications: async (filters: NotificationFilters = {}): Promise<NotificationListResponse> => {
    const search = filters.search?.trim().toLowerCase();
    try {
      const { items, unread } = await loadApiNotifications(filters);
      const filtered = items
        .filter((n) => (filters.type ? n.type === filters.type : true))
        .filter((n) => (filters.status ? n.status === filters.status : true))
        .filter((n) => (search ? `${n.title} ${n.message}`.toLowerCase().includes(search) : true));
      return { ...paginate(filtered, filters.page, filters.limit), unread };
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const all = await loadAllNotifications(filters.platformId);
      const filtered = all
        .filter((n) => (filters.type ? n.type === filters.type : true))
        .filter((n) => (filters.status ? n.status === filters.status : true))
        .filter((n) => (search ? `${n.title} ${n.message}`.toLowerCase().includes(search) : true));
      return {
        ...paginate(filtered, filters.page, filters.limit),
        unread: all.filter((n) => n.status === 'unread').length,
      };
    }
  },

  getNotificationById: async (id: string): Promise<Notification> => {
    try {
      const payload = await notificationsApi.get(id);
      return toNotification(payload.data);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const all = await loadAllNotifications();
      const match = all.find((n) => n.id === id);
      if (!match) throw new UserFacingError('This notification no longer exists.');
      return match;
    }
  },

  getUnreadCount: async (): Promise<number> => {
    try {
      return (await loadApiNotifications({ limit: 1 })).unread;
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const all = await loadAllNotifications();
      return all.filter((n) => n.status === 'unread').length;
    }
  },

  markAsRead: async (id: string): Promise<void> => {
    try {
      await notificationsApi.markRead(id);
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const ids = loadReadIds();
      ids.add(id);
      saveReadIds(ids);
    }
  },

  markAllAsRead: async (): Promise<void> => {
    try {
      await notificationsApi.markAllRead(requireOrganizationId());
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const all = await loadAllNotifications();
      const ids = loadReadIds();
      all.forEach((n) => ids.add(n.id));
      saveReadIds(ids);
    }
  },

  getPreferences: async (): Promise<AlertPreferences> => {
    try {
      return toAlertPreferences(await notificationPreferencesApi.get());
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      return loadLocalPreferences();
    }
  },

  updatePreferences: async (changes: Partial<AlertPreferences>): Promise<AlertPreferences> => {
    try {
      return toAlertPreferences(await notificationPreferencesApi.update(changes as ApiNotificationPreferences));
    } catch (error) {
      if (!isMissingEndpoint(error)) throw error;
      const next = { ...loadLocalPreferences(), ...changes };
      saveLocalPreferences(next);
      return next;
    }
  },

  getChannels: async (): Promise<NotificationChannel[]> => {
    const organizationId = requireOrganizationId();
    const channels = await channelsApi.list(organizationId);
    return channels.map(toChannel).sort((a, b) => a.name.localeCompare(b.name));
  },

  getOrCreateEmailChannel: async (destination: string): Promise<NotificationChannel> => {
    const value = destination.trim();
    const existing = (await notificationsService.getChannels()).find(
      (channel) => channel.type === 'email' && channel.destination?.toLowerCase() === value.toLowerCase(),
    );
    if (existing) return existing;
    return notificationsService.createChannel({ name: `Email alerts for ${value}`, type: 'email', destination: value });
  },

  createChannel: async (data: ChannelFormData): Promise<NotificationChannel> => {
    const organizationId = requireOrganizationId();
    if (!data.name.trim()) throw new UserFacingError('Give this channel a name.');
    const channel = await channelsApi.create({
      organization_id: organizationId,
      name: data.name.trim(),
      type: data.type,
      config: buildConfig(data.type, data.destination),
    });
    return toChannel(channel);
  },

  deleteChannel: (id: string) => channelsApi.remove(id),

  /** Rename a channel and, if a new destination is given, replace its settings. */
  updateChannel: async (
    channel: NotificationChannel,
    changes: { name: string; destination: string },
  ): Promise<NotificationChannel> => {
    if (!changes.name.trim()) throw new UserFacingError('Give this channel a name.');
    const body: { name: string; config?: Record<string, unknown> } = { name: changes.name.trim() };
    if (changes.destination.trim()) {
      body.config = buildConfig(channel.type as ChannelType, changes.destination);
    }
    return toChannel(await channelsApi.update(channel.id, body));
  },

  /** Issues a new webhook signing secret. The secret is only returned once. */
  rotateSecret: async (id: string): Promise<string | null> => {
    const channel = await channelSecretsApi.rotateSecret(id);
    return channel.signing_secret ?? null;
  },

  /** Sends a test alert. Returns a message describing the outcome. */
  testChannel: async (id: string): Promise<{ ok: boolean; message: string }> => {
    const result = await channelsApi.test(id);
    return result.status === 'sent'
      ? { ok: true, message: 'Test alert sent. Check that it arrived.' }
      : { ok: false, message: 'The test alert could not be delivered. Check the destination and try again.' };
  },
};
