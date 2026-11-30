import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Server, Trash2 } from 'lucide-react';
import { useClient } from '../hooks/useClient';
import { clientService } from '../services/clientService';
import { formatDate } from '../utils/client.utils';
import { usePlatforms } from '../../platform/hooks/usePlatforms';
import { StatusBadge } from '../../platform/components/StatusBadge';
import { formatDateTime } from '../../platform/utils/platform.utils';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';

export const ClientDetailsPage = () => {
  const navigate = useNavigate();
  const { clientId = '' } = useParams();
  const { role } = useOrganization();
  const editable = canEdit(role);
  const { client, loading, error, reload } = useClient(clientId);
  const platforms = usePlatforms({ clientId, limit: 100 });
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (loading) return <LoadingState label="Loading client…" />;

  if (error || !client) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState
          title="Client unavailable"
          message={error ?? 'This client could not be found. It may have been deleted.'}
          onRetry={error ? () => void reload() : undefined}
          action={
            <Link to="/clients" className={buttonClasses.secondary}>
              Back to clients
            </Link>
          }
        />
      </div>
    );
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${client.name}"? Its platforms will stay, but won't be grouped under this client.`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await clientService.deleteClient(client.id);
      navigate('/clients');
    } catch (err) {
      setDeleteError(getUserMessage(err, 'We could not delete this client. Please try again.'));
      setDeleting(false);
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link to="/clients" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
            <ArrowLeft size={14} />
            Clients
          </Link>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{client.name}</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Created {formatDate(client.createdAt)}</p>
            </div>
            {editable && (
              <div className="flex gap-2">
                <button type="button" onClick={() => navigate(`/clients/edit/${client.id}`)} className={buttonClasses.secondary}>
                  <Pencil size={15} />
                  Rename
                </button>
                <button type="button" disabled={deleting} onClick={() => void handleDelete()} className={buttonClasses.danger}>
                  <Trash2 size={15} />
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            )}
          </div>
        </div>

        {deleteError && <InlineAlert tone="error">{deleteError}</InlineAlert>}

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ['Platforms', client.platformCount],
            ['Online', client.onlineCount],
            ['Offline', client.offlineCount],
          ].map(([label, value]) => (
            <div key={label} className={`${cardClass} p-4`}>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
            </div>
          ))}
        </div>

        <section className={`${cardClass} p-6`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Platforms</h2>
            {editable && (
              <Link to="/platforms/add" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500">
                <Plus size={14} />
                Add platform
              </Link>
            )}
          </div>
          {platforms.loading ? (
            <LoadingState label="Loading platforms…" />
          ) : platforms.error ? (
            <ErrorState title="Platforms couldn't be loaded" message={platforms.error} onRetry={() => void platforms.reload()} />
          ) : platforms.platforms.length === 0 ? (
            <EmptyState
              icon={<Server size={24} />}
              title="No platforms assigned"
              message="Choose this client when adding or editing a platform."
            />
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {platforms.platforms.map((p) => (
                <li key={p.id}>
                  <Link to={`/platforms/${p.id}`} className="flex items-center justify-between gap-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-900 dark:text-white">{p.name}</span>
                      <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                        {p.url} · {p.lastChecked ? `checked ${formatDateTime(p.lastChecked)}` : 'not checked yet'}
                      </span>
                    </span>
                    <StatusBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
