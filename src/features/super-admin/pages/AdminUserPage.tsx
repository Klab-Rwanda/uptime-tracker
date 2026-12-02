import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { superAdminApi, type AdminUserDetail } from '../../../services/superAdminApi';
import { UserFacingError } from '../../../services/apiClient';
import { useAuth } from '../../../contexts/AuthContext';
import { roleLabel } from '../../client/services/organizationsService';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { Badge, Table } from '../components/Table';
import { Field, Modal, TypeToConfirm } from '../components/Modal';
import { useAdminData } from '../hooks/useAdminData';
import { formatDate, formatDateTime } from '../utils/format';
import { td } from '../utils/tableStyles';

type Dialog = 'rename' | 'verify' | 'deactivate' | 'reactivate' | 'delete';

export const AdminUserPage = () => {
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const { data: user, setData, error, reload } = useAdminData(
    () => superAdminApi.user(userId),
    [userId],
    'We could not load this user. Please try again.',
  );
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (error) {
    return (
      <ErrorState
        title="User unavailable"
        message={error}
        onRetry={() => void reload()}
        action={
          <Link to="/admin/users" className={buttonClasses.secondary}>
            All users
          </Link>
        }
      />
    );
  }
  if (!user || user.id !== userId) return <LoadingState label="Loading user…" />;

  const name = user.full_name || user.email;
  const isMe = user.id === me?.id;
  const open = (next: Dialog) => {
    setText(next === 'rename' ? user.full_name : '');
    setNotice(null);
    setDialog(next);
  };
  const close = () => setDialog(null);
  const apply = (updated: AdminUserDetail, message: string) => {
    setData(updated);
    setNotice(message);
    setDialog(null);
  };

  return (
    <>
      <Link to="/admin/users" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
        <ArrowLeft size={14} />
        Users
      </Link>
      <PageHeader
        title={name}
        description={user.email}
        actions={
          <>
            <button type="button" onClick={() => open('rename')} className={buttonClasses.secondary}>
              <Pencil size={15} />
              Rename
            </button>
            {!user.is_email_verified && (
              <button type="button" onClick={() => open('verify')} className={buttonClasses.secondary}>
                Verify email
              </button>
            )}
            {/* Never offer to lock yourself out. */}
            {!isMe && (
              <>
                <button type="button" onClick={() => open(user.is_active ? 'deactivate' : 'reactivate')} className={buttonClasses.secondary}>
                  {user.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
                <button type="button" onClick={() => open('delete')} className={buttonClasses.danger}>
                  <Trash2 size={15} />
                  Delete
                </button>
              </>
            )}
          </>
        }
      />

      <div className="space-y-6">
        {notice && (
          <InlineAlert tone="success" onDismiss={() => setNotice(null)}>
            {notice}
          </InlineAlert>
        )}
        <section className={`${cardClass} p-6`}>
          <div className="flex flex-wrap gap-2">
            {user.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}
            {user.is_email_verified ? <Badge tone="green">Email verified</Badge> : <Badge tone="amber">Email not verified</Badge>}
            {user.is_superuser && <Badge tone="indigo">Super admin</Badge>}
            {isMe && <Badge tone="gray">This is you</Badge>}
          </div>
          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray-500 dark:text-gray-400">Last sign-in</dt>
              <dd className="mt-1 text-gray-900 dark:text-white">{formatDateTime(user.last_login_at)}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">Joined</dt>
              <dd className="mt-1 text-gray-900 dark:text-white">{formatDate(user.created_at)}</dd>
            </div>
          </dl>
        </section>
        <section className={`${cardClass} p-6`}>
          <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-white">Organizations</h2>
          {user.memberships.length === 0 ? (
            <EmptyState title="Not a member of any organization" />
          ) : (
            <Table headings={['Organization', 'Role', 'Status']}>
              {user.memberships.map((membership) => (
                <tr key={membership.organization_id}>
                  <td className={td}>
                    <Link to={`/admin/organizations/${membership.organization_id}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {membership.name}
                    </Link>
                  </td>
                  <td className={td}>{roleLabel(membership.role)}</td>
                  <td className={td}>{membership.suspended ? <Badge tone="red">Suspended</Badge> : <Badge tone="green">Active</Badge>}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </div>

      {dialog === 'rename' && (
        <Modal
          title="Rename user"
          submitLabel="Save"
          errorMessage="We could not rename this user. Please try again."
          onClose={close}
          onSubmit={async () => {
            if (!text.trim()) throw new UserFacingError('Enter a name.');
            apply(await superAdminApi.updateUser(user.id, { full_name: text.trim() }), 'Name updated.');
          }}
        >
          <Field label="Full name">
            {(id) => <input id={id} value={text} maxLength={255} onChange={(e) => setText(e.target.value)} className={inputClass} />}
          </Field>
        </Modal>
      )}
      {dialog === 'verify' && (
        <Modal
          title={`Mark ${user.email} as verified?`}
          description="Only do this if you're sure the address belongs to this person."
          submitLabel="Mark as verified"
          errorMessage="We could not verify this email. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.updateUser(user.id, { is_email_verified: true }), 'Email marked as verified.')}
        />
      )}
      {dialog === 'deactivate' && (
        <Modal
          title={`Deactivate ${name}?`}
          description="They're signed out everywhere and can't sign in until you reactivate them."
          submitLabel="Deactivate"
          danger
          errorMessage="We could not deactivate this user. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.updateUser(user.id, { is_active: false }), `${name} is deactivated.`)}
        />
      )}
      {dialog === 'reactivate' && (
        <Modal
          title={`Reactivate ${name}?`}
          description="They'll be able to sign in again."
          submitLabel="Reactivate"
          errorMessage="We could not reactivate this user. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.updateUser(user.id, { is_active: true }), `${name} is active again.`)}
        />
      )}
      {dialog === 'delete' && (
        <Modal
          title={`Delete ${name}?`}
          description="This permanently deletes the account and can't be undone. To block access temporarily, deactivate it instead."
          submitLabel="Delete permanently"
          danger
          submitDisabled={text !== user.email}
          errorMessage="We could not delete this user. Please try again."
          onClose={close}
          onSubmit={async () => {
            await superAdminApi.deleteUser(user.id);
            navigate('/admin/users', { replace: true });
          }}
        >
          <TypeToConfirm expected={user.email} value={text} onChange={setText} />
        </Modal>
      )}
    </>
  );
};
