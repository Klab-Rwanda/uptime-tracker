import type { LogLevel } from '../types/logsIncidents.types';
import { DateRangePicker } from '../../../components/ui/DateRangePicker';
import { FilterDropdown } from '../../../components/ui/FilterDropdown';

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

/** Search-adjacent filters for check logs. Date changes commit only on Apply. */
export const LogFilters = ({ values, platforms, onChange }: LogFiltersProps) => <>
  <FilterDropdown
    label="Filter by result"
    value={values.level}
    onChange={(value) => onChange({ level: value as LogLevel | 'all' })}
    options={[
      { value: 'all', label: 'All results' },
      { value: 'INFO', label: 'Success' },
      { value: 'ERROR', label: 'Failure' },
      { value: 'WARNING', label: 'Pending' },
    ]}
  />
  <FilterDropdown
    label="Filter by platform"
    value={values.platformId}
    onChange={(platformId) => onChange({ platformId })}
    options={[{ value: 'all', label: 'All platforms' }, ...platforms.map(({ id, name }) => ({ value: id, label: name }))]}
  />
  <DateRangePicker
    label="Select date range"
    value={{ startDate: values.startDate, endDate: values.endDate }}
    onApply={({ startDate, endDate }) => onChange({ startDate, endDate })}
    disableFuture
  />
</>;
