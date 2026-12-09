import { RefreshCw, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { useActiveIncidents } from '../hooks/useActiveIncidents';
import { IncidentStatusBadge } from '../components/IncidentStatusBadge';
import { formatDateTime } from '../utils/logsIncidents.utils';

export const ActiveIncidentsPage = () => {
  const { incidents, loading, refreshing, error, reload } = useActiveIncidents();

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Active incidents"
          description="Open and acknowledged incidents for the selected organization. This list refreshes every 30 seconds."
          actions={
            <button type="button" onClick={() => void reload()} disabled={refreshing} className={buttonClasses.secondary}>
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          {loading ? (
            <LoadingState label="Loading active incidents…" />
          ) : error ? (
            <ErrorState title="Active incidents couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : incidents.length === 0 ? (
            <EmptyState icon={<AlertTriangle size={26} />} title="No active incidents" message="There are no open or acknowledged incidents for this organization." />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Incident</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Status</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Cause</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
                  {incidents.map((incident) => (
                    <tr key={incident.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-4 py-3 text-sm">
                        <Link to={`/incidents/${incident.id}`} className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                          {incident.title}
                        </Link>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {incident.platformId ? incident.platformName ?? 'Monitor incident' : incident.projectId ? 'Project incident' : 'Organization incident'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm"><IncidentStatusBadge status={incident.status} /></td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{incident.cause || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{formatDateTime(incident.startTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
