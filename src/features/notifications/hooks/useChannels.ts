import { useApiData } from '../../../hooks/useApiData';
import { notificationsService } from '../services/notificationsService';

/** Alert channels (email, Slack, webhook) for the current organization. */
export const useChannels = () => {
  const { data, ...rest } = useApiData(() => notificationsService.getChannels(), [], {
    errorMessage: 'We could not load your alert channels. Please try again.',
  });
  return { channels: data ?? [], ...rest };
};
