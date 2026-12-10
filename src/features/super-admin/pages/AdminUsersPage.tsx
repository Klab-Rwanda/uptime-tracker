import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, RefreshCw, Users } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { UserFacingError } from '../../../services/apiClient';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { CountUp } from '../../../components/ui/CountUp';
import { Pagination, SearchInput, selectClass } from '../../../components/ui/Pagination';
import { buttonClasses, inputClass } from '../../../components/ui/styles';
import { Table } from '../components/Table';
import { Breadcrumb, Initial, NoticeBanner, SegmentBar, StatusPill, SummaryCard, TableCard } from '../components/AdminUi';
import { bannerButton, relativeTime } from '../utils/adminUi';
import { Field, Modal } from '../components/Modal';
import { useAdminData } from '../hooks/useAdminData';
import { formatDate, formatDateTime } from '../utils/format';
import { td } from '../utils/tableStyles';

const LIMIT = 25;
const EMPTY = { name: '', email: '', password: '', verified: false };

export const AdminUsersPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const searchParam = params.get('q') ?? '';
  const [search, setSearch] = useState(searchParam);
  // The top bar search sends people here with ?q=.
  useEffect(() => setSearch(searchParam), [searchParam]);
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const q = useDebouncedValue(search.trim());

  useEffect(() => setPage(1), [q, status]);

  const { data, loading, error, reload } = useAdminData(
    () =>
      superAdminApi.users({
        q,
        active: status === 'all' ? undefined : status === 'active',
        limit: LIMIT,
        offset: (page - 1) * LIMIT,
      }),
    [q, status, page],
    'We could not load users. Please try again.',
  );

  const stats = useAdminData(() => superAdminApi.stats(), [], 'We could not load the totals.');
  const s = stats.data;
  const deactivated = s ? s.users - s.active_users : 0;

  const create = async () => {
    if (!form.name.trim()) throw new UserFacingError("Enter the person's name.");
    if (!form.email.trim()) throw new UserFacingError('Enter an email address.');
    if (form.password.length < 12) throw new UserFacingError('The password must be at least 12 characters.');
    const created = await superAdminApi.createUser({
      full_name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      is_email_verified: form.verified,
    });
    navigate(`/admin/users/${created.id}`);
  };

  return (
    <>
      <Breadcrumb current="Users" />
      <PageHeader
        title="Users"
        description="Every account on the platform."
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
            New user
          </button>
          </div>
        }
      />

      {deactivated > 0 && status !== 'inactive' && (
        <NoticeBanner
          tone="amber"
          action={<button type="button" className={bannerButton('amber')} onClick={() => setStatus('inactive')}>Show deactivated</button>}
        >
          <strong className="font-semibold">{deactivated.toLocaleString()} {deactivated === 1 ? 'account is' : 'accounts are'} deactivated</strong>
          {' '}· they can’t sign in until you reactivate them.
        </NoticeBanner>
      )}

      {s && (
        <section className="mb-6 grid gap-4 md:grid-cols-3" aria-label="User totals">
          <SummaryCard label="Account status" value={<CountUp value={s.users} />} unit={s.users === 1 ? 'account' : 'accounts'}>
            <SegmentBar
              segments={[
                { label: 'active', value: s.active_users, color: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
                { label: 'deactivated', value: deactivated, color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
              ]}
            />
          </SummaryCard>
          <SummaryCard
            label="New this week"
            tag={s.new_users_last_7d > 0 ? <StatusPill tone="green">Growing</StatusPill> : undefined}
            value={<CountUp value={s.new_users_last_7d} />}
            unit={s.new_users_last_7d === 1 ? 'person joined' : 'people joined'}
          >
            Accounts created in the last 7 days
          </SummaryCard>
          <SummaryCard label="Organizations" value={<CountUp value={s.organizations} />} unit="on the platform" to="/admin/organizations">
            {s.new_organizations_last_7d.toLocaleString()} new this week
          </SummaryCard>
        </section>
      )}

      <TableCard
        title="All users"
        count={data?.meta.total}
        filters={
        <div className="grid gap-3 sm:grid-cols-[minmax(0,320px)_200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email" label="Search users" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={selectClass}>
            <option value="all">All users</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
        }
      >
        {error ? (
          <ErrorState title="Users couldn't be loaded" message={error} onRetry={() => void reload()} />
        ) : !data ? (
          <LoadingState label="Loading users…" />
        ) : data.data.length === 0 ? (
          <EmptyState icon={<Users size={26} />} title="No users match" />
        ) : (
          <div aria-busy={loading} className={loading ? 'opacity-60' : ''}>
            <Table headings={['User', 'Organizations', 'Status', 'Last sign-in', 'Joined']}>
              {data.data.map((user) => (
                <tr key={user.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <Initial name={user.full_name || user.email} />
                      <span className="min-w-0">
                        <Link to={`/admin/users/${user.id}`} className="font-semibold text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400">
                          {user.full_name || user.email}
                        </Link>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">{user.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className={`${td} tabular-nums`}>{user.organizations}</td>
                  <td className={td}>
                    <span className="flex flex-wrap gap-1">
                      {user.is_active ? <StatusPill tone="green">Active</StatusPill> : <StatusPill tone="red">Deactivated</StatusPill>}
                      {!user.is_email_verified && <StatusPill tone="amber">Email not verified</StatusPill>}
                      {user.is_superuser && <StatusPill tone="indigo">Super admin</StatusPill>}
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    {user.last_login_at ? (
                      <span title={formatDateTime(user.last_login_at)}>{relativeTime(user.last_login_at)}</span>
                    ) : (
                      <span className="text-gray-400">Never</span>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(user.created_at)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} total={data.meta.total} limit={LIMIT} onPageChange={setPage} itemLabel="users" />
          </div>
        )}
      </TableCard>

      {creating && (
        <Modal
          title="New user"
          submitLabel="Create user"
          errorMessage="We could not create this user. Please try again."
          onSubmit={create}
          onClose={() => setCreating(false)}
        >
          <Field label="Full name">
            {(id) => (
              <input id={id} value={form.name} maxLength={255} autoComplete="off" onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
            )}
          </Field>
          <Field label="Email">
            {(id) => (
              <input id={id} type="email" value={form.email} autoComplete="off" onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
            )}
          </Field>
          <Field label="Starting password" hint="At least 12 characters. Ask them to change it after signing in.">
            {(id) => (
              <input
                id={id}
                type="password"
                value={form.password}
                maxLength={128}
                autoComplete="new-password"
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={inputClass}
              />
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={form.verified} onChange={(e) => setForm({ ...form, verified: e.target.checked })} />
            Mark their email as verified
          </label>
        </Modal>
      )}
    </>
  );
};
