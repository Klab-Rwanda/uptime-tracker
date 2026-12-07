import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Layout, LogOut, Moon, Palette, Save, Sun, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTheme, type Appearance } from '../../../contexts/ThemeContext';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canManageOrganization, organizationsService, roleLabel } from '../services/organizationsService';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { InlineAlert, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';

const APPEARANCE_OPTIONS: { value: Appearance; label: string; icon: React.ElementType }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Layout },
];

const Section = ({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) => (
  <section className={`${cardClass} overflow-hidden`}>
    <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4 dark:border-gray-700">
      <Icon size={16} strokeWidth={1.75} className="text-gray-600 dark:text-gray-400" />
      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
    </div>
    <div className="p-6">{children}</div>
  </section>
);

export const SettingsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { appearance, setAppearance } = useTheme();
  const { organization, role, renameOrganization, reload: reloadOrganizations } = useOrganization();
  const canRename = canManageOrganization(role);

  const [orgName, setOrgName] = useState(organization?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [orgNotice, setOrgNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  useEffect(() => {
    setOrgName(organization?.name ?? '');
  }, [organization?.id, organization?.name]);

  const handleSaveOrganization = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = orgName.trim();
    if (!trimmed) {
      setOrgNotice({ tone: 'error', text: 'Organization name cannot be empty.' });
      return;
    }
    setSaving(true);
    setOrgNotice(null);
    try {
      await renameOrganization(trimmed);
      setOrgNotice({ tone: 'success', text: 'Organization name updated.' });
    } catch (err) {
      const field = getFieldErrors(err, { name: 'name' }).name;
      setOrgNotice({ tone: 'error', text: field ?? getUserMessage(err, 'We could not save the organization name. Please try again.') });
    } finally {
      setSaving(false);
    }
  };

  const handleLeave = async () => {
    if (!organization) return;
    if (!window.confirm(`Leave "${organization.name}"? You'll lose access until someone invites you again.`)) return;
    setLeaving(true);
    setLeaveError(null);
    try {
      await organizationsService.leaveOrganization(organization.id);
      await reloadOrganizations();
      navigate('/dashboard');
    } catch (err) {
      setLeaveError(getUserMessage(err, 'We could not remove you from this organization. Please try again.'));
      setLeaving(false);
    }
  };

  const unchanged = orgName.trim() === (organization?.name ?? '');

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader title="Settings" description="Manage your organization and personal preferences." />

        <Section icon={Building2} title="Organization">
          <form onSubmit={handleSaveOrganization} noValidate className="space-y-4">
            <div>
              <label htmlFor="org-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Organization name
              </label>
              <input
                id="org-name"
                type="text"
                maxLength={120}
                value={orgName}
                onChange={(e) => {
                  setOrgName(e.target.value);
                  setOrgNotice(null);
                }}
                disabled={!canRename}
                className={inputClass}
              />
              {!canRename && (
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                  Only owners and administrators can rename the organization.
                </p>
              )}
            </div>
            {orgNotice && <InlineAlert tone={orgNotice.tone}>{orgNotice.text}</InlineAlert>}
            {canRename && (
              <button type="submit" disabled={saving || unchanged || !orgName.trim()} className={buttonClasses.primary}>
                <Save size={16} />
                {saving ? 'Saving…' : 'Save'}
              </button>
            )}
          </form>
        </Section>

        <Section icon={UserIcon} title="Your profile">
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Name</dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">{user?.name || '—'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="mt-1 truncate text-sm text-gray-900 dark:text-white">{user?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Role</dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">{roleLabel(role) || '—'}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            To change your password, sign out and use “Forgot password?” on the sign-in page.
          </p>
        </Section>

        <Section icon={Palette} title="Appearance">
          <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-gray-500 dark:text-gray-400">Saved on this device.</p><ThemeToggle /></div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
            {APPEARANCE_OPTIONS.map(({ value, label, icon: Icon }) => {
              const selected = appearance === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAppearance(value)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    selected
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon size={16} strokeWidth={1.5} />
                  {label}
                </button>
              );
            })}
          </div>
        </Section>

        {role && role !== 'owner' && (
          <Section icon={LogOut} title="Leave organization">
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
              You'll no longer see this organization's platforms, incidents or team.
            </p>
            {leaveError && (
              <div className="mb-4">
                <InlineAlert tone="error">{leaveError}</InlineAlert>
              </div>
            )}
            <button type="button" disabled={leaving} onClick={() => void handleLeave()} className={buttonClasses.danger}>
              {leaving ? 'Leaving…' : `Leave ${organization?.name ?? 'organization'}`}
            </button>
          </Section>
        )}
      </div>
    </div>
  );
};
