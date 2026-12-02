import { useCallback } from 'react';
import { LIVE } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { notificationsService } from '../services/notificationsService';
import type { NotificationFilters } from '../types/notifications.types';

export const useNotifications = (filters: NotificationFilters = {}) => {
  const { data, reload, ...rest } = useApiData(
    () => notificationsService.getNotifications(filters),
    [filters.search, filters.type, filters.status, filters.platformId, filters.page, filters.limit],
    { errorMessage: 'We could not load notifications. Please try again.', liveEvents: LIVE.incidents },
  );

  const markAsRead = useCallback(
    async (id: string) => {
      await notificationsService.markAsRead(id);
      await reload();
    },
    [reload],
  );

  const markAllAsRead = useCallback(async () => {
    await notificationsService.markAllAsRead();
    await reload();
  }, [reload]);

  return {
    notifications: data?.data ?? [],
    total: data?.total ?? 0,
    unread: data?.unread ?? 0,
    page: data?.page ?? 1,
    limit: data?.limit ?? filters.limit ?? 20,
    reload,
    markAsRead,
    markAllAsRead,
    ...rest,
  };
};
