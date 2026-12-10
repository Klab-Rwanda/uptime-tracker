import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Plus, RefreshCw } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { UserFacingError } from '../../../services/apiClient';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { CountUp } from '../../../components/ui/CountUp';
import { Pagination, SearchInput, selectClass } from '../../../components/ui/Pagination';
import { buttonClasses, inputClass } from '../../../components/ui/styles';
import { Table } from '../components/Table';
import { Breadcrumb, Initial, NoticeBanner, SegmentBar, StatusPill, SummaryCard, TableCard } from '../components/AdminUi';
import { bannerButton } from '../utils/adminUi';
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

  const stats = useAdminData(() => superAdminApi.stats(), [], 'We could not load the totals.');
  const s = stats.data;

  const create = async () => {
    if (!form.name.trim()) throw new UserFacingError('Enter a name for the organization.');
    if (!form.ownerEmail.trim()) throw new UserFacingError("Enter the owner's email.");
    const created = await superAdminApi.createOrganization({ name: form.name.trim(), owner_email: form.ownerEmail.trim() });
    navigate(`/admin/organizations/${created.id}`);
  };

  return (
    <>
      <Breadcrumb current="Organizations" />
      <PageHeader
        title="Organizations"
        description="Every organization on the platform."
        actions={
          <div className="flex items-center gap-3">
          <button
            type="button"
            className={buttonClasses.secondary}
            disabled={loading || stats.loading}
            onClick={() => {
              void reload();
              void stats.reload();
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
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
          </div>
        }
      />

      {s && s.suspended_organizations > 0 && status !== 'suspended' && (
        <NoticeBanner
          tone="amber"
          action={<button type="button" className={bannerButton('amber')} onClick={() => setStatus('suspended')}>Show suspended</button>}
        >
          <strong className="font-semibold">{s.suspended_organizations.toLocaleString()} {s.suspended_organizations === 1 ? 'organization is' : 'organizations are'} suspended</strong>
          {' '}· their members can’t use the workspace until you unsuspend it.
        </NoticeBanner>
      )}

      {s && (
        <section className="mb-6 grid gap-4 md:grid-cols-3" aria-label="Organization totals">
          <SummaryCard label="Organization status" value={<CountUp value={s.organizations} />} unit={s.organizations === 1 ? 'organization' : 'organizations'}>
            <SegmentBar
              segments={[
                { label: 'active', value: s.organizations - s.suspended_organizations, color: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
                { label: 'suspended', value: s.suspended_organizations, color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
              ]}
            />
          </SummaryCard>
          <SummaryCard
            label="Open incidents"
            tag={s.open_incidents > 0 ? <StatusPill tone="red">Urgent</StatusPill> : <StatusPill tone="green">All clear</StatusPill>}
            value={<span className={s.open_incidents > 0 ? 'text-red-600 dark:text-red-400' : ''}><CountUp value={s.open_incidents} /></span>}
            to="/admin"
          >
            {s.open_incidents > 0 ? 'See them on the overview' : 'Across all organizations'}
          </SummaryCard>
          <SummaryCard label="New this week" value={<CountUp value={s.new_organizations_last_7d} />} unit={s.new_organizations_last_7d === 1 ? 'organization' : 'organizations'}>
            {s.monitors.toLocaleString()} monitors across the platform
          </SummaryCard>
        </section>
      )}

      <TableCard
        title="All organizations"
        count={data?.meta.total}
        filters={
        <div className="grid gap-3 sm:grid-cols-[minmax(0,320px)_200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, slug or owner email" label="Search organizations" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={selectClass}>
            <option value="all">All organizations</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        }
      >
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
                <tr key={org.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <Initial name={org.name} />
                      <span className="min-w-0">
                        <Link to={`/admin/organizations/${org.id}`} className="font-semibold text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400">
                          {org.name}
                        </Link>
                        {org.slug && <span className="block text-xs text-gray-500 dark:text-gray-400">{org.slug}</span>}
                      </span>
                    </span>
                  </td>
                  <td className={td}>{org.owner_email ?? '—'}</td>
                  <td className={`${td} tabular-nums`}>{org.members}</td>
                  <td className={`${td} tabular-nums`}>{org.monitors}</td>
                  <td className={td}>
                    {org.open_incidents > 0 ? (
                      <span className="font-semibold tabular-nums text-red-600 dark:text-red-400">{org.open_incidents}</span>
                    ) : (
                      <span className="tabular-nums text-gray-400">0</span>
                    )}
                  </td>
                  <td className={td}>{org.suspended ? <StatusPill tone="red">Suspended</StatusPill> : <StatusPill tone="green">Active</StatusPill>}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(org.created_at)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} total={data.meta.total} limit={LIMIT} onPageChange={setPage} itemLabel="organizations" />
          </div>
        )}
      </TableCard>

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
