import { Link } from 'react-router-dom';
import { cardClass } from '../../../components/ui/styles';
import { EmptyState } from '../../../components/ui/Feedback';
import { formatDuration, type OpenIncident, type OrganizationHealth } from '../utils/overview';
import { Badge } from './Table';

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Open incidents across the platform, oldest first. */
export const OpenIncidentsPanel = ({ incidents, partial }: { incidents: OpenIncident[]; partial: boolean }) => {
  const now = Date.now();
  return (
    <section id="open-incidents" aria-labelledby="open-incidents-heading" className={`${cardClass} scroll-mt-24 p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="open-incidents-heading" className="text-base font-semibold text-gray-900 dark:text-white">Open incidents</h2>
        <Link to="/admin/organizations" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">View organizations</Link>
      </div>
      {incidents.length === 0 ? (
        <div className="mt-4"><EmptyState title="No open incidents" message="Every monitor that has failed has recovered." /></div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-medium text-gray-500 dark:text-gray-400">
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th scope="col" className="py-2 pr-3 font-medium">Monitor</th>
                <th scope="col" className="py-2 pr-3 font-medium">Organization</th>
                <th scope="col" className="py-2 pr-3 font-medium">Open for</th>
                <th scope="col" className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {incidents.slice(0, 8).map((incident) => (
                <tr key={incident.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-gray-900 dark:text-white">{incident.monitorName ?? 'Deleted monitor'}</p>
                    <p className="max-w-[170px] truncate text-xs text-gray-500 dark:text-gray-400" title={incident.title}>{incident.title}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <Link to={`/admin/organizations/${incident.organization.id}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">{incident.organization.name}</Link>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-3 tabular-nums">
                    <p className="font-medium text-gray-900 dark:text-white">{formatDuration(now - new Date(incident.startedAt).getTime())}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">since {time(incident.startedAt)}</p>
                  </td>
                  <td className="py-3">
                    <Badge tone={incident.status === 'acknowledged' ? 'amber' : 'red'}>{incident.status === 'acknowledged' ? 'Acknowledged' : 'Open'}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(partial || incidents.length > 8) && (
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">Showing the oldest {Math.min(8, incidents.length)}. Open an organization to see all of its incidents.</p>
          )}
        </div>
      )}
    </section>
  );
};

const squareTone = (status: string) =>
  status === 'up' ? 'bg-green-500' : status === 'down' ? 'bg-red-500' : 'bg-amber-400';

/** Organizations with open incidents, each monitor shown as one square in its current state. */
export const OrganizationsAtRisk = ({ organizations }: { organizations: OrganizationHealth[] }) => (
  <section aria-labelledby="at-risk-heading" className={`${cardClass} p-6`}>
    <div className="flex items-center justify-between gap-3">
      <h2 id="at-risk-heading" className="text-base font-semibold text-gray-900 dark:text-white">Organizations at risk</h2>
      <span className="text-xs text-gray-500 dark:text-gray-400">Monitors right now</span>
    </div>
    {organizations.length === 0 ? (
      <div className="mt-4"><EmptyState title="Nothing at risk" message="No organization has an open incident." /></div>
    ) : (
      <ul className="mt-4 space-y-4">
        {organizations.slice(0, 5).map((org) => {
          const up = org.monitors.filter((monitor) => monitor.status === 'up').length;
          const share = org.monitors.length ? Math.round((up / org.monitors.length) * 1000) / 10 : null;
          return (
            <li key={org.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <Link to={`/admin/organizations/${org.id}`} className="truncate font-semibold text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400">{org.name}</Link>
                <span className={`shrink-0 font-semibold tabular-nums ${share !== null && share < 90 ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                  {share === null ? 'No active monitors' : `${share}% up`}
                </span>
              </div>
              {org.monitors.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-[3px]" role="img" aria-label={`${up} of ${org.monitors.length} monitors up, ${org.openIncidents} open incidents`}>
                  {org.monitors.slice(0, 48).map((monitor) => (
                    <span key={monitor.id} title={`${monitor.name}: ${monitor.status}`} className={`h-4 w-3 rounded-sm ${squareTone(monitor.status)}`} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    )}
    <div className="mt-5 flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-green-500" />Up</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />Pending</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-500" />Down</span>
    </div>
  </section>
);
