import type { IncidentStatus } from '../types/logsIncidents.types';
import { selectClass } from '../../../components/ui/Pagination';
import { inputClass } from '../../../components/ui/styles';

export interface IncidentFilterValues {
  status: IncidentStatus | 'all';
  platformId: string | 'all';
  startDate: string;
  endDate: string;
}

interface IncidentFiltersProps {
  values: IncidentFilterValues;
  platforms: { id: string; name: string }[];
  onChange: (next: Partial<IncidentFilterValues>) => void;
}

/** Filters for incidents: status, platform and date range. */
export const IncidentFilters = ({ values, platforms, onChange }: IncidentFiltersProps) => (
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
    <select
      aria-label="Filter by status"
      value={values.status}
      onChange={(e) => onChange({ status: e.target.value as IncidentStatus | 'all' })}
      className={selectClass}
    >
      <option value="all">All statuses</option>
      <option value="open">Open</option>
      <option value="acknowledged">Acknowledged</option>
      <option value="resolved">Resolved</option>
    </select>
    <select
      aria-label="Filter by platform"
      value={values.platformId}
      onChange={(e) => onChange({ platformId: e.target.value })}
      className={selectClass}
    >
      <option value="all">All platforms</option>
      {platforms.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
    <input
      type="date"
      aria-label="Started from"
      value={values.startDate}
      max={values.endDate || undefined}
      onChange={(e) => onChange({ startDate: e.target.value })}
      className={inputClass}
    />
    <input
      type="date"
      aria-label="Started until"
      value={values.endDate}
      min={values.startDate || undefined}
      onChange={(e) => onChange({ endDate: e.target.value })}
      className={inputClass}
    />
  </div>
);
