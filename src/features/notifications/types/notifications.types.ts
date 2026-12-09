/**
 * Notifications are alerts generated from incidents: one when a platform goes
 * down and one when it recovers. The feed is read from the API when available.
 */
export type NotificationType = 'downtime' | 'recovery';

/** Read state comes from the API, with a local cache when it is unavailable. */
export type NotificationStatus = 'read' | 'unread';

export interface Notification {
  id: string;
  title: string;
  message: string;
  platformId: string | null;
  projectId?: string | null;
  platformName: string | null;
  incidentId: string;
  incidentTitle: string;
  type: NotificationType;
  status: NotificationStatus;
  timestamp: string;
}

export interface NotificationFilters {
  search?: string;
  type?: NotificationType;
  status?: NotificationStatus;
  platformId?: string;
  page?: number;
  limit?: number;
}

export interface NotificationListResponse {
  data: Notification[];
  total: number;
  unread: number;
  page: number;
  limit: number;
}

export interface AlertPreferences {
  downtime: boolean;
  recovery: boolean;
  email: boolean;
  slack: boolean;
  webhook: boolean;
}

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  downtime: true,
  recovery: true,
  email: true,
  slack: true,
  webhook: true,
};

export type ChannelType = 'email' | 'slack' | 'webhook';

/** Where alerts are delivered. */
export interface NotificationChannel {
  id: string;
  name: string;
  type: ChannelType | string;
  /** Human-readable description of the destination, e.g. the email address. */
  destination: string | null;
  createdAt: string;
}

export interface ChannelFormData {
  name: string;
  type: ChannelType;
  /** Email address, Slack webhook URL, or webhook URL depending on `type`. */
  destination: string;
}
