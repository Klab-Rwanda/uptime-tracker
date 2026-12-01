import { Link } from 'react-router-dom';
import type { Platform } from '../types/platform.types';
import { StatusBadge } from './StatusBadge';
import { formatDateTime, formatResponseTime } from '../utils/platform.utils';
import { UPTIME_LEVELS, formatUptime, uptimeLevel } from '../utils/uptime.utils';
import type { UptimeTotals } from '../../../services/monitoringApi';

interface PlatformTableProps {
  platforms: Platform[];
  busyId?: string | null;
  canEdit?: boolean;
  /** 24h uptime per platform id; the column is hidden when not provided. */
  uptime?: Map<string, UptimeTotals> | null;
  onEdit: (id: string) => void;
  onDelete: (platform: Platform) => void;
  onTogglePause: (platform: Platform) => void;
}

const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';
const td = 'whitespace-nowrap px-4 py-3 text-sm';

export const PlatformTable = ({ platforms, busyId, canEdit = true, uptime, onEdit, onDelete, onTogglePause }: PlatformTableProps) => (
  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-900/50">
        <tr>
          <th scope="col" className={th}>Name</th>
          <th scope="col" className={th}>Client</th>
          <th scope="col" className={th}>Status</th>
          {uptime && <th scope="col" className={th}>Uptime (24h)</th>}
          <th scope="col" className={th}>Last checked</th>
          <th scope="col" className={th}>Response</th>
          <th scope="col" className="relative px-4 py-3">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
        {platforms.map((platform) => {
          const busy = busyId === platform.id;
          return (
            <tr key={platform.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
              <td className={td}>
                <Link to={`/platforms/${platform.id}`} className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                  {platform.name}
                </Link>
                <p className="max-w-xs truncate text-xs text-gray-500 dark:text-gray-400" title={platform.url}>
                  {platform.url}
                </p>
              </td>
              <td className={`${td} text-gray-600 dark:text-gray-300`}>{platform.clientName ?? '—'}</td>
              <td className={td}>
                <StatusBadge status={platform.status} />
              </td>
              {uptime && (
                <td className={td}>
                  {(() => {
                    const totals = uptime.get(platform.id);
                    const level = uptimeLevel(totals?.uptime_percent ?? null, totals?.checks ?? 0);
                    return (
                      <span className="inline-flex items-center gap-1.5 tabular-nums text-gray-700 dark:text-gray-200" title={UPTIME_LEVELS[level].label}>
                        <span className={`h-2 w-2 rounded-sm ${UPTIME_LEVELS[level].fill}`} aria-hidden="true" />
                        {formatUptime(totals?.uptime_percent ?? null)}
                        <span className="sr-only">, {UPTIME_LEVELS[level].label}</span>
                      </span>
                    );
                  })()}
                </td>
              )}
              <td className={`${td} text-gray-600 dark:text-gray-300`}>
                {platform.lastChecked ? formatDateTime(platform.lastChecked) : 'Not checked yet'}
              </td>
              <td className={`${td} text-gray-600 dark:text-gray-300`}>{formatResponseTime(platform.responseTime)}</td>
              <td className={`${td} text-right font-medium`}>
                {canEdit && (
                  <div className="flex items-center justify-end gap-3">
                    <button type="button" onClick={() => onEdit(platform.id)} className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onTogglePause(platform)}
                      className="text-gray-600 hover:text-gray-900 disabled:opacity-50 dark:text-gray-300 dark:hover:text-white"
                    >
                      {platform.isActive ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(platform)}
                      className="text-red-600 hover:text-red-500 disabled:opacity-50"
                    >
                      Delete
                    </button>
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
