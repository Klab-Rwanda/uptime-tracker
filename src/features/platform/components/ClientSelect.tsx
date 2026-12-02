import { Link } from 'react-router-dom';
import { useAllClients } from '../../client/hooks/useClients';
import { selectClass } from '../../../components/ui/Pagination';

interface ClientSelectProps {
  id?: string;
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
  required?: boolean;
}

/** Dropdown of the organization's clients. */
export const ClientSelect = ({ id = 'client', value, onChange, label = 'Project', required = false }: ClientSelectProps) => {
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
        required={required}
        className={selectClass}
      >
        <option value="">{loading ? 'Loading projects…' : 'Select a project'}</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">Projects couldn't be loaded. Please retry before creating a monitor.</p>
      ) : (
        !loading &&
        clients.length === 0 && (
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            No projects yet.{' '}
            <Link to="/projects/add" className="font-medium text-indigo-600 hover:text-indigo-500">
              Create project
            </Link>{' '}
            before creating a monitor.
          </p>
        )
      )}
    </div>
  );
};
