import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Plus } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { UserFacingError } from '../../../services/apiClient';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { Pagination, SearchInput, selectClass } from '../../../components/ui/Pagination';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { Badge, Table } from '../components/Table';
import { Field, Modal } from '../components/Modal';
import { useAdminData } from '../hooks/useAdminData';
import { formatDate } from '../utils/format';
import { td } from '../utils/tableStyles';

const LIMIT = 25;
const EMPTY = { name: '', ownerEmail: '' };

export const AdminOrganizationsPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const searchParam = params.get('q') ?? '';
  const [search, setSearch] = useState(searchParam);
  // The top bar search sends people here with ?q=.
  useEffect(() => setSearch(searchParam), [searchParam]);
  const [status, setStatus] = useState<'all' | 'active' | 'suspended'>('all');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const q = useDebouncedValue(search.trim());

  useEffect(() => setPage(1), [q, status]);

  const { data, loading, error, reload } = useAdminData(
    () =>
      superAdminApi.organizations({
        q,
        suspended: status === 'all' ? undefined : status === 'suspended',
        limit: LIMIT,
        offset: (page - 1) * LIMIT,
      }),
    [q, status, page],
    'We could not load organizations. Please try again.',
  );

  const create = async () => {
    if (!form.name.trim()) throw new UserFacingError('Enter a name for the organization.');
    if (!form.ownerEmail.trim()) throw new UserFacingError("Enter the owner's email.");
    const created = await superAdminApi.createOrganization({ name: form.name.trim(), owner_email: form.ownerEmail.trim() });
    navigate(`/admin/organizations/${created.id}`);
  };

  return (
    <>
      <PageHeader
        title="Organizations"
        description="Every organization on the platform."
        actions={
          <button
            type="button"
            className={buttonClasses.primary}
            onClick={() => {
              setForm(EMPTY);
              setCreating(true);
            }}
          >
            <Plus size={16} />
            New organization
          </button>
        }
      />
      <section className={`${cardClass} p-4 sm:p-6`}>
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, slug or owner email" label="Search organizations" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={selectClass}>
            <option value="all">All organizations</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        {error ? (
          <ErrorState title="Organizations couldn't be loaded" message={error} onRetry={() => void reload()} />
        ) : !data ? (
          <LoadingState label="Loading organizations…" />
        ) : data.data.length === 0 ? (
          <EmptyState icon={<Building2 size={26} />} title={q || status !== 'all' ? 'No organizations match' : 'No organizations yet'} />
        ) : (
          <div aria-busy={loading} className={loading ? 'opacity-60' : ''}>
            <Table headings={['Organization', 'Owner', 'Members', 'Monitors', 'Open incidents', 'Status', 'Created']}>
              {data.data.map((org) => (
                <tr key={org.id}>
                  <td className={td}>
                    <Link to={`/admin/organizations/${org.id}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {org.name}
                    </Link>
                  </td>
                  <td className={td}>{org.owner_email ?? '—'}</td>
                  <td className={`${td} tabular-nums`}>{org.members}</td>
                  <td className={`${td} tabular-nums`}>{org.monitors}</td>
                  <td className={`${td} tabular-nums`}>{org.open_incidents}</td>
                  <td className={td}>{org.suspended ? <Badge tone="red">Suspended</Badge> : <Badge tone="green">Active</Badge>}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(org.created_at)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} total={data.meta.total} limit={LIMIT} onPageChange={setPage} itemLabel="organizations" />
          </div>
        )}
      </section>

      {creating && (
        <Modal
          title="New organization"
          submitLabel="Create organization"
          errorMessage="We could not create this organization. Please try again."
          onSubmit={create}
          onClose={() => setCreating(false)}
        >
          <Field label="Organization name">
            {(id) => <input id={id} value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />}
          </Field>
          <Field label="Owner's email" hint="The person who will own and run this organization.">
            {(id) => <input id={id} type="email" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} className={inputClass} />}
          </Field>
        </Modal>
      )}
    </>
  );
};
