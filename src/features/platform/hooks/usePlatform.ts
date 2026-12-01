import { useApiData } from '../../../hooks/useApiData';
import { useRealtimeEvent } from '../../../contexts/RealtimeContext';
import { LIVE, isAboutMonitor } from '../../../services/realtimeEvents';
import { applyCheckEvent, platformService } from '../services/platformService';

/** A single platform by id, kept live. */
export const usePlatform = (id: string) => {
  const { data, setData, ...rest } = useApiData(() => platformService.getPlatformById(id), [id], {
    enabled: Boolean(id),
    errorMessage: 'We could not load this platform. Please try again.',
    liveEvents: ['monitor.changed'],
    liveFilter: isAboutMonitor(id),
  });

  useRealtimeEvent(
    LIVE.checks,
    (event) => event.data && setData((prev) => (prev ? applyCheckEvent(prev, event.data!) : prev)),
    { debounceMs: 0, filter: isAboutMonitor(id), enabled: Boolean(id) },
  );

  return { platform: data, ...rest };
};
