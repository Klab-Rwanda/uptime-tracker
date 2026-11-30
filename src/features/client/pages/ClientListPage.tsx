import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Plus } from 'lucide-react';
import { useClients } from '../hooks/useClients';
import { clientService } from '../services/clientService';
import { ClientTable } from '../components/ClientTable';
import type { Client } from '../types/client.types';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit } from '../services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass } from '../../../components/ui/styles';
import { Pagination, SearchInput } from '../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export const ClientListPage = () => {
  const navigate = useNavigate();
  const { role } = useOrganization();
  const editable = canEdit(role);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => setPage(1), [debouncedSearch]);

  const { clients, total, loading, error, reload } = useClients({
    search: debouncedSearch || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const handleDelete = async (client: Client) => {
    const warning =
      client.platformCount > 0
        ? `Delete "${client.name}"? Its ${client.platformCount} platform(s) will no longer be grouped under it.`
        : `Delete "${client.name}"?`;
    if (!window.confirm(warning)) return;
    setBusyId(client.id);
    setNotice(null);
    try {
      await clientService.deleteClient(client.id);
      setNotice({ tone: 'success', text: `"${client.name}" was deleted.` });
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, `We couldn't delete "${client.name}". Please try again.`) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Clients"
          description="Group platforms by customer, product or team."
          actions={
            editable && (
              <Link to="/clients/add" className={buttonClasses.primary}>
                <Plus size={16} />
                Add client
              </Link>
            )
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 w-full sm:max-w-sm">
            <SearchInput value={search} onChange={setSearch} placeholder="Search clients" label="Search clients" />
          </div>

          {notice && (
            <div className="mb-3">
              <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
                {notice.text}
              </InlineAlert>
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading clients…" />
          ) : error ? (
            <ErrorState title="Clients couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : clients.length === 0 ? (
            debouncedSearch ? (
              <EmptyState title={`No clients match "${debouncedSearch}"`} />
            ) : (
              <EmptyState
                icon={<Briefcase size={26} />}
                title="No clients yet"
                message="Create a client to group related platforms together."
                action={
                  editable ? (
                    <Link to="/clients/add" className={buttonClasses.primary}>
                      <Plus size={16} />
                      Add client
                    </Link>
                  ) : undefined
                }
              />
            )
          ) : (
            <>
              <ClientTable
                clients={clients}
                busyId={busyId}
                canEdit={editable}
                onEdit={(id) => navigate(`/clients/edit/${id}`)}
                onDelete={(client) => void handleDelete(client)}
              />
              <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="clients" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
