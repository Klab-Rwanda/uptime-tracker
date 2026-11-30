import { apiRequest } from '../../../services/apiClient';
import {
  Notification,
  NotificationFilters,
  NotificationListResponse,
  NotificationPreferences,
  PlatformNotificationPreferences,
} from '../types/notifications.types';

interface ApiEnvelope<T> {
  data: T;
}

/**
 * Notifications API service.
 * Uses /v1/notification-channels endpoints.
 * NOTE: /v1/notification-channels endpoint is not yet implemented on the backend.
 * Flagged as "not yet implemented" — return empty data instead of crashing.
 */
export const notificationsService = {
  getNotifications: async (_filters?: NotificationFilters): Promise<NotificationListResponse> => {
    try {
      const response = await apiRequest<ApiEnvelope<NotificationListResponse>>(
        '/v1/notification-channels',
        { authenticated: true }
      );
      return response.data;
    } catch (err) {
      // /v1/notification-channels endpoint is not yet implemented on the backend
      // Return empty response instead of showing 422 error
      console.warn('Notification channels endpoint not yet implemented:', err);
      return { data: [], total: 0, page: 1, limit: 20 };
    }
  },

  getNotificationById: async (_id: string): Promise<Notification> => {
    try {
      const response = await apiRequest<ApiEnvelope<Notification>>(
        `/v1/notification-channels/${_id}`,
        { authenticated: true }
      );
      return response.data;
    } catch (err) {
      console.warn('Notification channel detail endpoint not yet implemented:', err);
      // Return minimal notification
      return { id: _id, title: '', message: '', status: 'unread' as const, type: 'info' as const, platformId: null, platformName: null, incidentId: null, incidentTitle: null, timestamp: new Date().toISOString(), createdAt: new Date().toISOString() };
    }
  },

  markAsRead: async (_id: string): Promise<Notification> => {
    try {
      const response = await apiRequest<ApiEnvelope<Notification>>(
        `/v1/notification-channels/${_id}/read`,
        { method: 'POST', authenticated: true }
      );
      return response.data;
    } catch (err) {
      console.warn('Mark as read endpoint not yet implemented:', err);
      // Return updated notification
      return { id: _id, title: '', message: '', status: 'read' as const, type: 'info' as const, platformId: null, platformName: null, incidentId: null, incidentTitle: null, timestamp: new Date().toISOString(), createdAt: new Date().toISOString() };
    }
  },

  markAllAsRead: async (): Promise<void> => {
    try {
      await apiRequest<never>('/v1/notification-channels/read-all', {
        method: 'POST',
        authenticated: true,
      });
    } catch (err) {
      console.warn('Mark all as read endpoint not yet implemented:', err);
    }
  },

  getPreferences: async (): Promise<NotificationPreferences> => {
    try {
      const response = await apiRequest<ApiEnvelope<NotificationPreferences>>(
        '/v1/notification-preferences',
        { authenticated: true }
      );
      return response.data;
    } catch (err) {
      console.warn('Notification preferences endpoint not yet implemented:', err);
      return { emailEnabled: false, downtimeAlerts: false, recoveryNotifications: false, anomalyAlerts: false, platformPreferences: {} };
    }
  },

  updatePreferences: async (_data: Partial<NotificationPreferences>): Promise<NotificationPreferences> => {
    try {
      const response = await apiRequest<ApiEnvelope<NotificationPreferences>>('/v1/notification-preferences', {
        method: 'PATCH',
        authenticated: true,
        body: _data,
      });
      return response.data;
    } catch (err) {
      console.warn('Update preferences endpoint not yet implemented:', err);
      return { emailEnabled: false, downtimeAlerts: false, recoveryNotifications: false, anomalyAlerts: false, platformPreferences: {} };
    }
  },

  updatePlatformPreferences: async (
    _platformId: string,
    _data: Partial<PlatformNotificationPreferences>,
  ): Promise<NotificationPreferences> => {
    try {
      const response = await apiRequest<ApiEnvelope<NotificationPreferences>>('/v1/notification-preferences/platform', {
        method: 'PATCH',
        authenticated: true,
        body: _data,
      });
      return response.data;
    } catch (err) {
      console.warn('Update platform preferences endpoint not yet implemented:', err);
      return { emailEnabled: false, downtimeAlerts: false, recoveryNotifications: false, anomalyAlerts: false, platformPreferences: {} };
    }
  },
};
