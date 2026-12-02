import { Link } from 'react-router-dom';
import type { Incident } from '../types/logsIncidents.types';
import { formatDateTime, formatDuration } from '../utils/logsIncidents.utils';
import { IncidentStatusBadge } from './IncidentStatusBadge';

interface IncidentTableProps {
  incidents: Incident[];
  busyId?: string | null;
  canAct?: boolean;
  onAcknowledge?: (incident: Incident) => void;
  onResolve?: (incident: Incident) => void;
}

const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';
const td = 'whitespace-nowrap px-4 py-3 text-sm';

export const IncidentTable = ({ incidents, busyId, canAct = true, onAcknowledge, onResolve }: IncidentTableProps) => (
  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-900/50">
        <tr>
          <th scope="col" className={th}>Incident</th>
          <th scope="col" className={th}>Status</th>
          <th scope="col" className={th}>Started</th>
          <th scope="col" className={th}>Duration</th>
          <th scope="col" className="relative px-4 py-3">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
        {incidents.map((incident) => {
          const busy = busyId === incident.id;
          return (
            <tr key={incident.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
              <td className="px-4 py-3 text-sm">
                <Link to={`/incidents/${incident.id}`} className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                  {incident.title}
                </Link>
                <p className="text-xs text-gray-500 dark:text-gray-400">{incident.platformName ?? 'Removed platform'}</p>
              </td>
              <td className={td}>
                <IncidentStatusBadge status={incident.status} />
              </td>
              <td className={`${td} text-gray-600 dark:text-gray-300`}>{formatDateTime(incident.startTime)}</td>
              <td className={`${td} text-gray-600 dark:text-gray-300`}>
                {formatDuration(incident.duration)}
                {!incident.recoveryTime && <span className="ml-1 text-xs text-red-600 dark:text-red-400">(ongoing)</span>}
              </td>
              <td className={`${td} text-right font-medium`}>
                {canAct && incident.status !== 'resolved' && (
                  <div className="flex items-center justify-end gap-3">
                    {incident.status === 'open' && onAcknowledge && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAcknowledge(incident)}
                        className="text-gray-700 hover:text-gray-900 disabled:opacity-50 dark:text-gray-300 dark:hover:text-white"
                      >
                        Acknowledge
                      </button>
                    )}
                    {onResolve && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onResolve(incident)}
                        className="text-indigo-600 hover:text-indigo-500 disabled:opacity-50 dark:text-indigo-400"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
