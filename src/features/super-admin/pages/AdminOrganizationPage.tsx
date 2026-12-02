import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  superAdminApi,
  type AdminMember,
  type AdminOrganizationDetail,
  type AssignableRole,
} from '../../../services/superAdminApi';
import { getUserMessage, UserFacingError } from '../../../services/apiClient';
import { roleLabel } from '../../client/services/organizationsService';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { selectClass } from '../../../components/ui/Pagination';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { Badge, Table } from '../components/Table';
import { Field, Modal, TypeToConfirm } from '../components/Modal';
import { useAdminData } from '../hooks/useAdminData';
import { formatDate, formatDateTime } from '../utils/format';
import { td } from '../utils/tableStyles';

const ROLES: AssignableRole[] = ['admin', 'editor', 'viewer'];

type Dialog =
  | { kind: 'edit' | 'suspend' | 'unsuspend' | 'delete' | 'add' }
  | { kind: 'remove' | 'owner'; member: AdminMember };

const monitorTone = (status: string) => (status === 'up' ? 'green' : status === 'down' ? 'red' : 'gray');
const incidentTone = (status: string) => (status === 'resolved' ? 'green' : status === 'acknowledged' ? 'amber' : 'red');
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const heading = 'text-base font-semibold text-gray-900 dark:text-white';

export const AdminOrganizationPage = () => {
  const { organizationId = '' } = useParams();
  const navigate = useNavigate();
  const { data: org, setData, error, reload } = useAdminData(
    () => superAdminApi.organization(organizationId),
    [organizationId],
    'We could not load this organization. Please try again.',
  );
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', reason: '', confirm: '', email: '', role: 'viewer' as AssignableRole });
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [busyMember, setBusyMember] = useState<string | null>(null);

  if (error) {
    return (
      <ErrorState
        title="Organization unavailable"
        message={error}
        onRetry={() => void reload()}
        action={
          <Link to="/admin/organizations" className={buttonClasses.secondary}>
            All organizations
          </Link>
        }
      />
    );
  }
  if (!org || org.id !== organizationId) return <LoadingState label="Loading organization…" />;

  const open = (next: Dialog) => {
    setForm({ name: org.name, slug: org.slug ?? '', reason: '', confirm: '', email: '', role: 'viewer' });
    setNotice(null);
    setDialog(next);
  };
  const close = () => setDialog(null);
  const apply = (updated: AdminOrganizationDetail, text: string) => {
    setData(updated);
    setNotice({ tone: 'success', text });
    setDialog(null);
  };

  const changeRole = async (member: AdminMember, role: AssignableRole) => {
    setBusyMember(member.user_id);
    setNotice(null);
    try {
      apply(await superAdminApi.changeRole(org.id, member.user_id, role), `${member.full_name || member.email} is now ${roleLabel(role)}.`);
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not change this role. Please try again.') });
    } finally {
      setBusyMember(null);
    }
  };

  return (
    <>
      <Link to="/admin/organizations" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
        <ArrowLeft size={14} />
        Organizations
      </Link>
      <PageHeader
        title={org.name}
        description={`Owner: ${org.owner_email ?? 'none'} · Created ${formatDate(org.created_at)}`}
        actions={
          <>
            <button type="button" onClick={() => open({ kind: 'edit' })} className={buttonClasses.secondary}>
              <Pencil size={15} />
              Edit
            </button>
            <button type="button" onClick={() => open({ kind: org.suspended ? 'unsuspend' : 'suspend' })} className={buttonClasses.secondary}>
              {org.suspended ? 'Restore access' : 'Suspend'}
            </button>
            <button type="button" onClick={() => open({ kind: 'delete' })} className={buttonClasses.danger}>
              <Trash2 size={15} />
              Delete
            </button>
          </>
        }
      />

      <div className="space-y-6">
        {notice && (
          <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
            {notice.text}
          </InlineAlert>
        )}
        {org.suspended && (
          <InlineAlert tone="error">
            Suspended {formatDateTime(org.suspended_at, '')}. Its members are locked out, its checks have stopped and its status pages are hidden.
            {org.suspended_reason && <span className="mt-1 block">Reason: {org.suspended_reason}</span>}
          </InlineAlert>
        )}

        <section className={`${cardClass} p-6`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className={heading}>Members ({org.members})</h2>
            <button type="button" onClick={() => open({ kind: 'add' })} className={buttonClasses.secondary}>
              <Plus size={15} />
              Add member
            </button>
          </div>
          <Table headings={['Person', 'Role', 'Joined', 'Actions']}>
            {org.member_list.map((member) => {
              const isOwner = member.role === 'owner';
              const name = member.full_name || member.email;
              return (
                <tr key={member.user_id}>
                  <td className={td}>
                    <Link to={`/admin/users/${member.user_id}`} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {name}
                    </Link>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">{member.email}</span>
                  </td>
                  <td className={td}>
                    {isOwner ? (
                      <Badge tone="amber">Owner</Badge>
                    ) : (
                      <select
                        aria-label={`Role for ${name}`}
                        value={member.role}
                        disabled={busyMember === member.user_id}
                        onChange={(e) => void changeRole(member, e.target.value as AssignableRole)}
                        className={selectClass}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {roleLabel(role)}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(member.joined_at)}</td>
                  <td className={td}>
                    {!isOwner && (
                      <span className="flex gap-3 whitespace-nowrap font-medium">
                        <button type="button" onClick={() => open({ kind: 'owner', member })} className="hover:underline">
                          Make owner
                        </button>
                        <button type="button" onClick={() => open({ kind: 'remove', member })} className="text-red-600 hover:underline dark:text-red-400">
                          Remove
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        </section>

        <section className={`${cardClass} p-6`}>
          <h2 className={`${heading} mb-4`}>Monitors ({org.monitors})</h2>
          {org.monitor_list.length === 0 ? (
            <EmptyState title="No monitors" />
          ) : (
            <Table headings={['Name', 'Type', 'Status', 'Last checked']}>
              {org.monitor_list.map((monitor) => (
                <tr key={monitor.id}>
                  <td className={`${td} font-medium`}>{monitor.name}</td>
                  <td className={`${td} uppercase`}>{monitor.type}</td>
                  <td className={td}>
                    <Badge tone={monitor.is_active ? monitorTone(monitor.status) : 'gray'}>
                      {monitor.is_active ? capitalize(monitor.status) : 'Paused'}
                    </Badge>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(monitor.last_checked_at)}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>

        <section className={`${cardClass} p-6`}>
          <h2 className={`${heading} mb-4`}>Recent incidents ({org.open_incidents} open)</h2>
          {org.recent_incidents.length === 0 ? (
            <EmptyState title="No incidents" />
          ) : (
            <Table headings={['Incident', 'Status', 'Started', 'Resolved']}>
              {org.recent_incidents.map((incident) => (
                <tr key={incident.id}>
                  <td className={`${td} font-medium`}>{incident.title}</td>
                  <td className={td}>
                    <Badge tone={incidentTone(incident.status)}>{capitalize(incident.status)}</Badge>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(incident.started_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(incident.resolved_at, 'Ongoing')}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </div>

      {dialog?.kind === 'edit' && (
        <Modal
          title="Edit organization"
          submitLabel="Save"
          errorMessage="We could not save these changes. Please try again."
          onClose={close}
          onSubmit={async () => {
            if (!form.name.trim()) throw new UserFacingError('Enter a name for the organization.');
            const slug = form.slug.trim();
            apply(
              await superAdminApi.updateOrganization(org.id, { name: form.name.trim(), ...(slug && slug !== org.slug ? { slug } : {}) }),
              'Organization updated.',
            );
          }}
        >
          <Field label="Name">
            {(id) => <input id={id} value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />}
          </Field>
          <Field label="Short name (slug)">
            {(id) => <input id={id} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputClass} />}
          </Field>
        </Modal>
      )}
      {dialog?.kind === 'suspend' && (
        <Modal
          title={`Suspend ${org.name}?`}
          description="Its members are locked out, its checks stop and its public status pages are hidden. You can restore it later."
          submitLabel="Suspend"
          danger
          submitDisabled={!form.reason.trim()}
          errorMessage="We could not suspend this organization. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.suspend(org.id, form.reason.trim()), `${org.name} is suspended.`)}
        >
          <Field label="Reason">
            {(id) => (
              <textarea id={id} rows={3} maxLength={500} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputClass} />
            )}
          </Field>
        </Modal>
      )}
      {dialog?.kind === 'unsuspend' && (
        <Modal
          title={`Restore ${org.name}?`}
          description="Its members get access again, and its checks and status pages come back."
          submitLabel="Restore access"
          errorMessage="We could not restore this organization. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.unsuspend(org.id), `${org.name} is active again.`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <Modal
          title={`Delete ${org.name}?`}
          description="This permanently deletes the organization and everything in it, including monitors, history and incidents. It can't be undone. To block access temporarily, suspend it instead."
          submitLabel="Delete permanently"
          danger
          submitDisabled={form.confirm !== org.name}
          errorMessage="We could not delete this organization. Please try again."
          onClose={close}
          onSubmit={async () => {
            await superAdminApi.deleteOrganization(org.id, form.confirm);
            navigate('/admin/organizations', { replace: true });
          }}
        >
          <TypeToConfirm expected={org.name} value={form.confirm} onChange={(confirm) => setForm({ ...form, confirm })} />
        </Modal>
      )}
      {dialog?.kind === 'add' && (
        <Modal
          title="Add member"
          submitLabel="Add member"
          submitDisabled={!form.email.trim()}
          errorMessage="We could not add this person. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.addMember(org.id, form.email.trim(), form.role), `${form.email.trim()} was added.`)}
        >
          <Field label="Email">
            {(id) => <input id={id} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />}
          </Field>
          <Field label="Role in this organization">
            {(id) => (
              <select id={id} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AssignableRole })} className={selectClass}>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(role)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </Modal>
      )}
      {dialog?.kind === 'remove' && (
        <Modal
          title={`Remove ${dialog.member.full_name || dialog.member.email}?`}
          description={`They lose access to ${org.name}. Their account stays.`}
          submitLabel="Remove"
          danger
          errorMessage="We could not remove this person. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.removeMember(org.id, dialog.member.user_id), 'Member removed.')}
        />
      )}
      {dialog?.kind === 'owner' && (
        <Modal
          title={`Make ${dialog.member.full_name || dialog.member.email} the owner?`}
          description={`They take over ${org.name} from ${org.owner_email ?? 'the current owner'}.`}
          submitLabel="Transfer ownership"
          errorMessage="We could not transfer ownership. Please try again."
          onClose={close}
          onSubmit={async () => apply(await superAdminApi.transferOwnership(org.id, dialog.member.user_id), 'Ownership transferred.')}
        />
      )}
    </>
  );
};
