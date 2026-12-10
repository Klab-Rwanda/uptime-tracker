import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  const [params] = useSearchParams();
  const searchParam = params.get('q') ?? '';
  const [search, setSearch] = useState(searchParam);
  // The top bar search sends people here with ?q=.
  useEffect(() => setSearch(searchParam), [searchParam]);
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
        ? `Delete "${client.name}"? Its ${client.platformCount} monitor(s) will no longer be grouped under this project.`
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
          title="Projects"
          description="A project is a website or service you want to watch. Add its URL once, then attach monitors to it."
          actions={
            editable && (
              <Link to="/projects/add" className={buttonClasses.primary}>
                <Plus size={16} />
                Add project
              </Link>
            )
          }
        />

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 w-full sm:max-w-sm">
            <SearchInput value={search} onChange={setSearch} placeholder="Search projects" label="Search projects" />
          </div>

          {notice && (
            <div className="mb-3">
              <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
                {notice.text}
              </InlineAlert>
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading projects…" />
          ) : error ? (
            <ErrorState title="Projects couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : clients.length === 0 ? (
            debouncedSearch ? (
              <EmptyState title={`No projects match "${debouncedSearch}"`} />
            ) : (
              <EmptyState
                icon={<Briefcase size={26} />}
                title="No projects yet"
                message="Create a project to group related monitors together."
                action={
                  editable ? (
                    <Link to="/projects/add" className={buttonClasses.primary}>
                      <Plus size={16} />
                      Add project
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
                onEdit={(id) => navigate(`/projects/edit/${id}`)}
                onDelete={(client) => void handleDelete(client)}
              />
              <Pagination page={page} total={total} limit={PAGE_SIZE} onPageChange={setPage} itemLabel="projects" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
