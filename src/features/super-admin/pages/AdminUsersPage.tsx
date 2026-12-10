import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useDebouncedValue } from '../../../hooks/useApiData';
import { UserFacingError } from '../../../services/apiClient';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { Pagination, SearchInput, selectClass } from '../../../components/ui/Pagination';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { Badge, Table } from '../components/Table';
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
      <PageHeader
        title="Users"
        description="Every account on the platform."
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
            New user
          </button>
        }
      />
      <section className={`${cardClass} p-4 sm:p-6`}>
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email" label="Search users" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={selectClass}>
            <option value="all">All users</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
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
                <tr key={user.id}>
                  <td className={td}>
                    <Link to={`/admin/users/${user.id}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {user.full_name || user.email}
                    </Link>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">{user.email}</span>
                  </td>
                  <td className={`${td} tabular-nums`}>{user.organizations}</td>
                  <td className={td}>
                    <span className="flex flex-wrap gap-1">
                      {user.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}
                      {!user.is_email_verified && <Badge tone="amber">Email not verified</Badge>}
                      {user.is_superuser && <Badge tone="indigo">Super admin</Badge>}
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(user.last_login_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(user.created_at)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} total={data.meta.total} limit={LIMIT} onPageChange={setPage} itemLabel="users" />
          </div>
        )}
      </section>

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
