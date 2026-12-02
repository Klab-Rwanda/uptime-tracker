import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminOrganization } from '../../../services/superAdminApi';
import { EmptyState } from '../../../components/ui/Feedback';
import { Badge } from './Table';
import { topOrganizations, type OrganizationMetric } from '../utils/charts';

const METRICS: { value: OrganizationMetric; label: string; description: string; empty: string }[] = [
  { value: 'monitors', label: 'Monitors', description: 'Who uses the platform most', empty: 'No organization has monitors yet' },
  { value: 'open_incidents', label: 'Open incidents', description: 'Who may need help right now', empty: 'No open incidents' },
];

/** Ranked bars. Every value is printed, so the chart doubles as its own table. */
export const TopOrganizationsChart = ({ organizations }: { organizations: AdminOrganization[] }) => {
  const [metric, setMetric] = useState<OrganizationMetric>('monitors');
  const info = METRICS.find((item) => item.value === metric) ?? METRICS[0];
  const top = topOrganizations(organizations, metric);
  const max = top[0]?.[metric] ?? 1;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Top organizations</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{info.description}</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900" role="group" aria-label="Rank by">
          {METRICS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={metric === item.value}
              onClick={() => setMetric(item.value)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                metric === item.value
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {top.length === 0 ? (
        <EmptyState title={info.empty} />
      ) : (
        <ol className="space-y-1">
          {top.map((org) => (
            <li key={org.id}>
              <Link
                to={`/admin/organizations/${org.id}`}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-4 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700/40"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-gray-900 dark:text-white" title={org.name}>
                    {org.name}
                  </span>
                  {org.suspended && <Badge tone="red">Suspended</Badge>}
                </span>
                <span className="flex items-center gap-2 pr-12">
                  <span className="h-4 min-w-[4px] shrink-0 rounded-r bg-indigo-600 dark:bg-indigo-400" style={{ width: `${(org[metric] / max) * 100}%` }} />
                  <span className="tabular-nums text-gray-700 dark:text-gray-300">{org[metric].toLocaleString()}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
