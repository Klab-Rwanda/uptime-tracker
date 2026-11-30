import { Link } from 'react-router-dom';
import type { Log } from '../types/logsIncidents.types';
import { formatDateTime } from '../utils/logsIncidents.utils';
import { LogSeverityBadge } from './LogSeverityBadge';

const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';

/** Check results with time, platform, outcome, response time and details. */
export const LogTable = ({ logs, showPlatform = true }: { logs: Log[]; showPlatform?: boolean }) => (
  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-900/50">
        <tr>
          <th scope="col" className={th}>Time</th>
          {showPlatform && <th scope="col" className={th}>Platform</th>}
          <th scope="col" className={th}>Result</th>
          <th scope="col" className={th}>Response</th>
          <th scope="col" className={th}>Details</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
        {logs.map((log) => (
          <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
            <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{formatDateTime(log.timestamp)}</td>
            {showPlatform && (
              <td className="whitespace-nowrap px-4 py-3 text-sm">
                <Link to={`/platforms/${log.platformId}`} className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                  {log.platformName ?? 'View platform'}
                </Link>
              </td>
            )}
            <td className="whitespace-nowrap px-4 py-3">
              <LogSeverityBadge level={log.level} />
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
              {log.responseTime !== null ? `${log.responseTime} ms` : '—'}
            </td>
            <td className="max-w-md truncate px-4 py-3 text-sm text-gray-700 dark:text-gray-300" title={log.message}>
              {log.message}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
