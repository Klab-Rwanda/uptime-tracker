const shownIncidentIds = new Set<string>();

const keyFor = (organizationId: string, incidentId: string) => `${organizationId}:${incidentId}`;

export const markIncidentAsShown = (organizationId: string, incidentId: string) => {
  shownIncidentIds.add(keyFor(organizationId, incidentId));
};

export const hasIncidentBeenShown = (organizationId: string, incidentId: string) =>
  shownIncidentIds.has(keyFor(organizationId, incidentId));
