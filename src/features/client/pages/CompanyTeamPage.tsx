import { useState, type FormEvent } from 'react';
import { Crown, Mail, Shield, UserPlus, Users } from 'lucide-react';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import {
  canManageOrganization,
  organizationsService,
  roleLabel,
  type OrganizationInvitation,
  type OrganizationMember,
} from '../services/organizationsService';
import { formatDate } from '../utils/client.utils';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';

const INVITE_ROLES = [
  { value: 'viewer', label: 'Viewer', description: 'Can view platforms, incidents, logs and notifications.' },
  { value: 'editor', label: 'Editor', description: 'Viewer access plus managing platforms, clients and incidents.' },
  { value: 'admin', label: 'Administrator', description: 'Editor access plus organization settings and team management.' },
];

const ROLE_BADGE: Record<string, string> = {
  owner: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  editor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  viewer: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface TeamData {
  members: OrganizationMember[];
  invitations: OrganizationInvitation[];
  invitationsUnavailable: boolean;
}

export const CompanyTeamPage = () => {
  const { organization, role, reload: reloadOrganizations } = useOrganization();
  const { user } = useAuth();
  const canManage = canManageOrganization(role);
  const isOwner = role === 'owner';

  const { data, loading, error, reload } = useApiData<TeamData>(
    async () => {
      const organizationId = requireOrganizationId();
      const [members, invitations] = await Promise.all([
        organizationsService.getMembers(organizationId),
        canManage
          ? organizationsService.getInvitations(organizationId).then(
              (list) => ({ list, unavailable: false }),
              () => ({ list: [] as OrganizationInvitation[], unavailable: true }),
            )
          : Promise.resolve({ list: [] as OrganizationInvitation[], unavailable: false }),
      ]);
      return {
        members,
        invitations: invitations.list.filter((i) => i.status === 'pending'),
        invitationsUnavailable: invitations.unavailable,
      };
    },
    [canManage],
    { errorMessage: 'We could not load your team. Please try again.' },
  );

  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const members = data?.members ?? [];
  const invitations = data?.invitations ?? [];

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const address = email.trim().toLowerCase();
    if (!address) return setEmailError('Enter an email address.');
    if (!EMAIL_PATTERN.test(address)) return setEmailError('Enter a valid email address.');
    if (members.some((m) => m.email.toLowerCase() === address)) return setEmailError('This person is already a member.');
    if (invitations.some((i) => i.email.toLowerCase() === address)) return setEmailError('An invitation is already pending for this email.');

    setInviting(true);
    try {
      await organizationsService.inviteMember(requireOrganizationId(), address, inviteRole);
      setEmail('');
      setNotice({ tone: 'success', text: `Invitation sent to ${address}.` });
      await reload();
    } catch (err) {
      const fieldErrors = getFieldErrors(err, { email: 'email', role: 'role' });
      if (fieldErrors.email) setEmailError(fieldErrors.email);
      else setNotice({ tone: 'error', text: fieldErrors.role ?? getUserMessage(err, 'We could not send the invitation. Please try again.') });
    } finally {
      setInviting(false);
    }
  };

  const runAction = async (id: string, action: () => Promise<void>, success: string, failure: string) => {
    setBusyId(id);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: 'success', text: success });
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, failure) });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = (member: OrganizationMember) => {
    const name = member.full_name || member.email;
    if (!window.confirm(`Remove ${name} from ${organization?.name ?? 'this organization'}?`)) return;
    void runAction(
      member.user_id,
      () => organizationsService.removeMember(requireOrganizationId(), member.user_id),
      `${name} was removed.`,
      `We couldn't remove ${name}. Please try again.`,
    );
  };

  const handleTransfer = (member: OrganizationMember) => {
    const name = member.full_name || member.email;
    if (!window.confirm(`Make ${name} the owner? You'll become an administrator and can't undo this yourself.`)) return;
    void runAction(
      member.user_id,
      async () => {
        await organizationsService.transferOwnership(requireOrganizationId(), member.user_id);
        await reloadOrganizations();
      },
      `${name} is now the owner.`,
      'We could not transfer ownership. Please try again.',
    );
  };

  const handleCancelInvite = (invite: OrganizationInvitation) =>
    void runAction(
      invite.id,
      () => organizationsService.cancelInvitation(requireOrganizationId(), invite.id),
      `Invitation to ${invite.email} was cancelled.`,
      'We could not cancel the invitation. Please try again.',
    );

  if (loading) return <LoadingState label="Loading team…" />;

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader title="Team" description={`People with access to ${organization?.name ?? 'this organization'}.`} />

        {error && <ErrorState title="Team couldn't be loaded" message={error} onRetry={() => void reload()} />}
        {notice && (
          <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
            {notice.text}
          </InlineAlert>
        )}

        {canManage && (
          <section className={`${cardClass} overflow-hidden`}>
            <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4 dark:border-gray-700">
              <UserPlus size={16} className="text-gray-600 dark:text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Invite a teammate</h2>
            </div>
            <form onSubmit={handleInvite} noValidate className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                <div>
                  <label htmlFor="invite-email" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Email
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError(null);
                    }}
                    placeholder="teammate@company.com"
                    className={`${inputClass} ${emailError ? 'border-red-300' : ''}`}
                    aria-invalid={!!emailError}
                  />
                  {emailError && <p className="mt-1.5 text-xs text-red-600">{emailError}</p>}
                </div>
                <div>
                  <label htmlFor="invite-role" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Role
                  </label>
                  <select id="invite-role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className={selectClass}>
                    {INVITE_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <Shield size={13} className="mt-0.5 shrink-0" />
                {INVITE_ROLES.find((r) => r.value === inviteRole)?.description}
              </p>
              <button type="submit" disabled={inviting} className={buttonClasses.primary}>
                <Mail size={16} />
                {inviting ? 'Sending…' : 'Send invitation'}
              </button>
            </form>
          </section>
        )}

        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4 dark:border-gray-700">
            <Users size={16} className="text-gray-600 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Members ({members.length})</h2>
          </div>
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {members.map((member) => {
              const isSelf = member.user_id === user?.id;
              const memberIsOwner = member.role === 'owner';
              return (
                <li key={member.user_id} className="flex items-center gap-4 px-6 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                    {(member.full_name || member.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      {member.full_name || member.email}
                      {isSelf && <span className="ml-1 text-gray-500">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {member.email} · joined {formatDate(member.created_at)}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_BADGE[member.role] ?? ROLE_BADGE.viewer}`}>
                    {memberIsOwner && <Crown size={10} />}
                    {roleLabel(member.role)}
                  </span>
                  {!isSelf && !memberIsOwner && (canManage || isOwner) && (
                    <div className="flex shrink-0 gap-3 text-xs font-medium">
                      {isOwner && (
                        <button
                          type="button"
                          disabled={busyId === member.user_id}
                          onClick={() => handleTransfer(member)}
                          className="text-gray-600 hover:text-gray-900 disabled:opacity-50 dark:text-gray-300"
                        >
                          Make owner
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          disabled={busyId === member.user_id}
                          onClick={() => handleRemove(member)}
                          className="text-red-600 hover:text-red-500 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {canManage && (
          <section className={`${cardClass} overflow-hidden`}>
            <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4 dark:border-gray-700">
              <Mail size={16} className="text-gray-600 dark:text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Pending invitations</h2>
            </div>
            <div className="p-6">
              {data?.invitationsUnavailable ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Pending invitations couldn't be loaded right now.</p>
              ) : invitations.length === 0 ? (
                <EmptyState title="No pending invitations" />
              ) : (
                <ul className="space-y-3">
                  {invitations.map((invite) => (
                    <li key={invite.id} className="flex items-center gap-4 rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-700">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{invite.email}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {roleLabel(invite.role)} · sent {formatDate(invite.created_at)} · expires {formatDate(invite.expires_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === invite.id}
                        onClick={() => handleCancelInvite(invite)}
                        className="text-xs font-medium text-gray-500 hover:text-red-600 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default CompanyTeamPage;
