import { useEffect } from 'react';
import { useApiData } from '../../../hooks/useApiData';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { incidentsService } from '../services/logsIncidentsService';
import { markIncidentAsShown } from '../services/incidentNotificationState';

const REFRESH_INTERVAL_MS = 30_000;

export const useActiveIncidents = () => {
  const { organizationId } = useOrganization();
  const { data, ...rest } = useApiData(
    async () => {
      const incidents = organizationId ? await incidentsService.getActiveIncidents(organizationId) : [];
      if (organizationId) incidents.forEach((incident) => markIncidentAsShown(organizationId, incident.id));
      return { organizationId, incidents };
    },
    [organizationId],
    { enabled: Boolean(organizationId), errorMessage: 'We could not load active incidents. Please try again.' },
  );

  useEffect(() => {
    if (!organizationId) return undefined;
    const timer = setInterval(() => void rest.reload(), REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [organizationId, rest.reload]);

  return {
    ...rest,
    incidents: data?.organizationId === organizationId ? data.incidents : [],
    loading: rest.loading || Boolean(organizationId && data?.organizationId !== organizationId),
  };
};
