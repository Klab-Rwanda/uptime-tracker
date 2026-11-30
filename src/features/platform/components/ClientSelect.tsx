import { Link } from 'react-router-dom';
import { useAllClients } from '../../client/hooks/useClients';
import { selectClass } from '../../../components/ui/Pagination';

interface ClientSelectProps {
  id?: string;
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
}

/** Dropdown of the organization's clients. */
export const ClientSelect = ({ id = 'client', value, onChange, label = 'Client' }: ClientSelectProps) => {
  const { clients, loading, error } = useAllClients();

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={loading}
        className={selectClass}
      >
        <option value="">{loading ? 'Loading clients…' : 'No client'}</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">Clients couldn't be loaded. You can assign one later.</p>
      ) : (
        !loading &&
        clients.length === 0 && (
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            No clients yet.{' '}
            <Link to="/clients/add" className="font-medium text-indigo-600 hover:text-indigo-500">
              Create one
            </Link>{' '}
            to group platforms.
          </p>
        )
      )}
    </div>
  );
};
