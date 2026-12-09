import { useCallback } from 'react';
import { LIVE, isAboutIncident } from '../../../services/realtimeEvents';
import { useApiData } from '../../../hooks/useApiData';
import { incidentsService, logsService } from '../services/logsIncidentsService';
import type { IncidentDetail, Log } from '../types/logsIncidents.types';

interface IncidentWithLogs {
  incident: IncidentDetail;
  relatedLogs: Log[];
}

/** A single incident with its timeline and the checks around it. */
export const useIncident = (incidentId: string) => {
  const { data, reload, ...rest } = useApiData<IncidentWithLogs>(
    async () => {
      const incident = await incidentsService.getIncidentById(incidentId);
      // Checks from 15 minutes before the incident until it recovered (or now).
      const since = new Date(new Date(incident.startTime).getTime() - 15 * 60_000).toISOString();
      const until = incident.recoveryTime ?? undefined;
      const relatedLogs = incident.platformId
        ? await logsService
            .getLogsForPlatform(incident.platformId, since, until, incident.platformName)
            .catch(() => [] as Log[])
        : [];
      return { incident, relatedLogs };
    },
    [incidentId],
    {
      enabled: Boolean(incidentId),
      errorMessage: 'We could not load this incident. Please try again.',
      liveEvents: LIVE.incidents,
      liveFilter: isAboutIncident(incidentId),
    },
  );

  const acknowledge = useCallback(async () => {
    await incidentsService.acknowledgeIncident(incidentId);
    await reload();
  }, [incidentId, reload]);

  const resolve = useCallback(async () => {
    await incidentsService.resolveIncident(incidentId);
    await reload();
  }, [incidentId, reload]);

  const addNote = useCallback(
    async (note: string) => {
      await incidentsService.addNote(incidentId, note);
      await reload();
    },
    [incidentId, reload],
  );

  return {
    incident: data?.incident ?? null,
    relatedLogs: data?.relatedLogs ?? [],
    reload,
    acknowledge,
    resolve,
    addNote,
    ...rest,
  };
};
