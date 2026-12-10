import { superAdminApi, type AdminOrganization, type AdminOrganizationDetail, type ChecksPoint } from '../../../services/superAdminApi';

const HOUR = 3_600_000;

/** "3h 12m", "45m", "2d 4h". */
export const formatDuration = (ms: number) => {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

/** "just now", "2 min ago", "1 h ago". */
export const formatAgo = (from: number, now: number) => {
  const minutes = Math.floor((now - from) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ago`;
};

/** Checks and failures in the window [now - fromHours, now - toHours). */
const windowTotals = (points: ChecksPoint[], now: number, fromHours: number, toHours: number) =>
  points
    .filter((point) => {
      const start = new Date(point.start).getTime();
      return start >= now - fromHours * HOUR && start < now - toHours * HOUR;
    })
    .reduce((sum, point) => ({ checks: sum.checks + point.checks, failed: sum.failed + point.failed }), { checks: 0, failed: 0 });

const rate = ({ checks, failed }: { checks: number; failed: number }) => (checks === 0 ? null : (failed / checks) * 100);

/** Failure rate now (from the 24h chart) and for the 24 hours before (from the 7d chart). */
export const failureRates = (day: ChecksPoint[], week: ChecksPoint[] | null, now = Date.now()) => {
  const current = rate(day.reduce((sum, point) => ({ checks: sum.checks + point.checks, failed: sum.failed + point.failed }), { checks: 0, failed: 0 }));
  const previous = week ? rate(windowTotals(week, now, 48, 24)) : null;
  return { current, previous };
};

export interface OpenIncident {
  id: string;
  title: string;
  status: string;
  startedAt: string;
  monitorName: string | null;
  monitorType: string | null;
  organization: { id: string; name: string };
}

export interface OrganizationHealth {
  id: string;
  name: string;
  openIncidents: number;
  /** Current status of each active monitor, worst first. */
  monitors: { id: string; name: string; status: string }[];
}

const MAX_ORGANIZATIONS = 8;
const statusRank = (status: string) => (status === 'down' ? 0 : status === 'up' ? 2 : 1);

/**
 * Open incidents and per-organization monitor health. The API has no
 * platform-wide incident list, so it reads the organizations that report
 * open incidents (most first).
 */
export const loadAttention = async (organizations: AdminOrganization[]) => {
  const affected = organizations
    .filter((org) => org.open_incidents > 0 && !org.suspended_at)
    .sort((a, b) => b.open_incidents - a.open_incidents)
    .slice(0, MAX_ORGANIZATIONS);
  const details: AdminOrganizationDetail[] = await Promise.all(affected.map((org) => superAdminApi.organization(org.id)));

  const incidents: OpenIncident[] = details
    .flatMap((org) =>
      org.recent_incidents
        .filter((incident) => incident.status !== 'resolved' && !incident.resolved_at)
        .map((incident) => {
          const monitor = org.monitor_list.find((item) => item.id === incident.monitor_id);
          return {
            id: incident.id,
            title: incident.title,
            status: incident.status,
            startedAt: incident.started_at,
            monitorName: monitor?.name ?? null,
            monitorType: monitor?.type ?? null,
            organization: { id: org.id, name: org.name },
          };
        }),
    )
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());

  const health: OrganizationHealth[] = details.map((org) => ({
    id: org.id,
    name: org.name,
    openIncidents: org.open_incidents,
    monitors: org.monitor_list
      .filter((monitor) => monitor.is_active)
      .map(({ id, name, status }) => ({ id, name, status }))
      .sort((a, b) => statusRank(a.status) - statusRank(b.status)),
  }));

  return { incidents, health, partial: organizations.filter((org) => org.open_incidents > 0).length > MAX_ORGANIZATIONS };
};
