import { getActiveOrganizationId, requireOrganizationId } from '../../../services/organizationStore';
import { channelSecretsApi, channelsApi, paginate, type ApiChannel, type ChannelType } from '../../../services/monitoringApi';
import { UserFacingError } from '../../../services/apiClient';
import { listAllIncidents } from '../../logs-incidents/services/logsIncidentsService';
import type { Incident } from '../../logs-incidents/types/logsIncidents.types';
import type {
  ChannelFormData,
  Notification,
  NotificationChannel,
  NotificationFilters,
  NotificationListResponse,
} from '../types/notifications.types';

/* ------------------------------ Read state ------------------------------ */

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
  // Keep the most recent 1000 ids so storage stays small.
  localStorage.setItem(readKey(), JSON.stringify([...ids].slice(-1000)));
};

/* ------------------------- Incidents → notifications ------------------------- */

const platformLabel = (incident: Incident) => incident.platformName ?? 'A platform';

const toNotifications = (incident: Incident, readIds: Set<string>): Notification[] => {
  const base = {
    platformId: incident.platformId,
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

/* -------------------------------- Channels -------------------------------- */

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

/* --------------------------------- Service --------------------------------- */

export const notificationsService = {
  getNotifications: async (filters: NotificationFilters = {}): Promise<NotificationListResponse> => {
    const all = await loadAllNotifications(filters.platformId);
    const search = filters.search?.trim().toLowerCase();
    const filtered = all
      .filter((n) => (filters.type ? n.type === filters.type : true))
      .filter((n) => (filters.status ? n.status === filters.status : true))
      .filter((n) => (search ? `${n.title} ${n.message}`.toLowerCase().includes(search) : true));
    return {
      ...paginate(filtered, filters.page, filters.limit),
      unread: all.filter((n) => n.status === 'unread').length,
    };
  },

  getNotificationById: async (id: string): Promise<Notification> => {
    const all = await loadAllNotifications();
    const match = all.find((n) => n.id === id);
    if (!match) throw new UserFacingError('This notification no longer exists.');
    return match;
  },

  getUnreadCount: async (): Promise<number> => {
    const all = await loadAllNotifications();
    return all.filter((n) => n.status === 'unread').length;
  },

  markAsRead: (id: string) => {
    const ids = loadReadIds();
    ids.add(id);
    saveReadIds(ids);
  },

  markAllAsRead: async () => {
    const all = await loadAllNotifications();
    const ids = loadReadIds();
    all.forEach((n) => ids.add(n.id));
    saveReadIds(ids);
  },

  getChannels: async (): Promise<NotificationChannel[]> => {
    const organizationId = requireOrganizationId();
    const channels = await channelsApi.list(organizationId);
    return channels.map(toChannel).sort((a, b) => a.name.localeCompare(b.name));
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
