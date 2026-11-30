import type { PlatformMonitoringHistory } from '../types/platformDetails.types';
import { formatDateTime, formatResponseTime } from '../utils/platform.utils';
import { EmptyState } from '../../../components/ui/Feedback';

const RESULT_STYLES: Record<string, { label: string; className: string; bar: string }> = {
  up: { label: 'Up', className: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300', bar: 'bg-green-500' },
  down: { label: 'Down', className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300', bar: 'bg-red-500' },
  pending: { label: 'Pending', className: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300', bar: 'bg-gray-300' },
};

/** Recent check results: a compact status strip followed by a table. */
export const MonitoringHistory = ({ history }: { history: PlatformMonitoringHistory[] }) => {
  if (history.length === 0) {
    return (
      <EmptyState
        title="No checks recorded yet"
        message="Results will appear here after the first scheduled check runs."
      />
    );
  }

  const strip = [...history].slice(0, 60).reverse();

  return (
    <div className="space-y-4">
      <div className="flex h-8 items-end gap-0.5" role="img" aria-label="Recent check results, oldest to newest">
        {strip.map((entry) => (
          <span
            key={entry.id}
            title={`${RESULT_STYLES[entry.status].label} · ${formatDateTime(entry.timestamp)}`}
            className={`h-full flex-1 rounded-sm ${RESULT_STYLES[entry.status].bar}`}
          />
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900/50">
            <tr>
              {['Time', 'Result', 'Response', 'Details'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
            {history.slice(0, 50).map((entry) => (
              <tr key={entry.id}>
                <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900 dark:text-gray-100">{formatDateTime(entry.timestamp)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${RESULT_STYLES[entry.status].className}`}>
                    {RESULT_STYLES[entry.status].label}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{formatResponseTime(entry.responseTime)}</td>
                <td className="max-w-md truncate px-4 py-3 text-sm text-gray-600 dark:text-gray-300" title={entry.message ?? undefined}>
                  {entry.message || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
