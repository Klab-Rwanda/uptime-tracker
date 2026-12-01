import { useCallback } from 'react';
import { useApiData } from '../../../hooks/useApiData';
import { notificationsService } from '../services/notificationsService';

export const useNotification = (notificationId: string) => {
  const { data, setData, ...rest } = useApiData(
    () => notificationsService.getNotificationById(notificationId),
    [notificationId],
    { enabled: Boolean(notificationId), errorMessage: 'We could not load this notification. Please try again.' },
  );

  const markAsRead = useCallback(async () => {
    await notificationsService.markAsRead(notificationId);
    setData((prev) => (prev ? { ...prev, status: 'read' } : prev));
  }, [notificationId, setData]);

  return { notification: data, markAsRead, ...rest };
};
