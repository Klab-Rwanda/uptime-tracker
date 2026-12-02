import { useAllClients } from '../../client/hooks/useClients';
import { selectClass } from '../../../components/ui/Pagination';
import { STATUS_OPTIONS } from '../utils/platform.utils';
import type { PlatformStatus } from '../types/platform.types';

interface PlatformFilterProps {
  status: PlatformStatus | 'all';
  clientId: string | 'all';
  onStatusChange: (status: PlatformStatus | 'all') => void;
  onClientChange: (clientId: string | 'all') => void;
}

/** Status and project filters for the monitor list. */
export const PlatformFilter = ({ status, clientId, onStatusChange, onClientChange }: PlatformFilterProps) => {
  const { clients } = useAllClients();

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <select
        aria-label="Filter by status"
        value={status}
        onChange={(e) => onStatusChange(e.target.value as PlatformStatus | 'all')}
        className={selectClass}
      >
        <option value="all">All statuses</option>
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by project"
        value={clientId}
        onChange={(e) => onClientChange(e.target.value)}
        className={selectClass}
      >
        <option value="all">All projects</option>
        <option value="none">No project</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </select>
    </div>
  );
};
