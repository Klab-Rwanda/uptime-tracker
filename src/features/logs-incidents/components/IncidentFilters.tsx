import type { IncidentStatus } from '../types/logsIncidents.types';
import { DateRangePicker } from '../../../components/ui/DateRangePicker';
import { FilterDropdown } from '../../../components/ui/FilterDropdown';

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

export const IncidentFilters = ({ values, platforms, onChange }: IncidentFiltersProps) => <>
  <FilterDropdown
    label="Filter by status"
    value={values.status}
    onChange={(status) => onChange({ status: status as IncidentStatus | 'all' })}
    options={[
      { value: 'all', label: 'All statuses' },
      { value: 'open', label: 'Open' },
      { value: 'acknowledged', label: 'Acknowledged' },
      { value: 'resolved', label: 'Resolved' },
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
