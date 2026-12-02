import type { LogLevel } from '../types/logsIncidents.types';
import { selectClass } from '../../../components/ui/Pagination';
import { inputClass } from '../../../components/ui/styles';

export interface LogFilterValues {
  level: LogLevel | 'all';
  platformId: string | 'all';
  startDate: string;
  endDate: string;
}

interface LogFiltersProps {
  values: LogFilterValues;
  platforms: { id: string; name: string }[];
  onChange: (next: Partial<LogFilterValues>) => void;
}

/** Filters for check logs: result, platform and date range. */
export const LogFilters = ({ values, platforms, onChange }: LogFiltersProps) => (
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
    <select
      aria-label="Filter by result"
      value={values.level}
      onChange={(e) => onChange({ level: e.target.value as LogLevel | 'all' })}
      className={selectClass}
    >
      <option value="all">All results</option>
      <option value="INFO">Success</option>
      <option value="ERROR">Failure</option>
      <option value="WARNING">Pending</option>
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
      aria-label="From date"
      value={values.startDate}
      max={values.endDate || undefined}
      onChange={(e) => onChange({ startDate: e.target.value })}
      className={inputClass}
    />
    <input
      type="date"
      aria-label="To date"
      value={values.endDate}
      min={values.startDate || undefined}
      onChange={(e) => onChange({ endDate: e.target.value })}
      className={inputClass}
    />
  </div>
);
