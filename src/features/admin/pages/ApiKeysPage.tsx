import { useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Plus } from 'lucide-react';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import { API_KEY_SCOPES, apiKeysApi, type ApiKey, type ApiKeyCreated } from '../../../services/monitoringApi';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canManageOrganization } from '../../client/services/organizationsService';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';

const SCOPE_GROUPS: { label: string; resource: string }[] = [
  { label: 'Platforms', resource: 'monitors' },
  { label: 'Clients', resource: 'projects' },
  { label: 'Incidents', resource: 'incidents' },
  { label: 'Maintenance', resource: 'maintenance' },
  { label: 'Alert channels', resource: 'notification_channels' },
  { label: 'Status pages', resource: 'status_pages' },
  { label: 'Organization', resource: 'organizations' },
  { label: 'Audit log', resource: 'audit_logs' },
];

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';

export const ApiKeysPage = () => {
  const { role } = useOrganization();
  const manageable = canManageOrganization(role);
  const { data, loading, error, reload } = useApiData(() => apiKeysApi.list(requireOrganizationId()), [], {
    errorMessage: 'We could not load API keys. Please try again.',
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<string[]>(['monitors:read', 'monitors:write']);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<ApiKeyCreated | null>(null);
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const toggleScope = (scope: string) =>
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) return setFormError('Give this key a name so you know where it is used.');
    if (scopes.length === 0) return setFormError('Choose at least one permission.');
    setSaving(true);
    try {
      const key = await apiKeysApi.create(requireOrganizationId(), name.trim(), scopes);
      setCreated(key);
      setCopied(false);
      setShowForm(false);
      setName('');
      await reload();
    } catch (err) {
      const field = getFieldErrors(err, { name: 'name', scopes: 'scopes' });
      setFormError(field.name ?? field.scopes ?? getUserMessage(err, 'We could not create the API key. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.key);
      setCopied(true);
    } catch {
      setNotice({ tone: 'error', text: 'Copying failed. Select the key and copy it manually.' });
    }
  };

  const handleRevoke = async (key: ApiKey) => {
    if (!window.confirm(`Revoke "${key.name}"? Anything using it will stop working immediately.`)) return;
    setBusyId(key.id);
    setNotice(null);
    try {
      await apiKeysApi.revoke(key.id);
      setNotice({ tone: 'success', text: `"${key.name}" was revoked.` });
      if (created?.id === key.id) setCreated(null);
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not revoke this key. Please try again.') });
    } finally {
      setBusyId(null);
    }
  };

  const keys = data ?? [];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          title="API keys"
          description="Let scripts and integrations use the API on behalf of this organization."
          actions={
            manageable &&
            !showForm && (
              <button type="button" className={buttonClasses.primary} onClick={() => setShowForm(true)}>
                <Plus size={16} />
                Create key
              </button>
            )
          }
        />

        {created && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-5 dark:border-green-900/50 dark:bg-green-950/30" role="status">
            <p className="font-semibold text-green-900 dark:text-green-200">"{created.name}" was created</p>
            <p className="mt-1 text-sm text-green-800 dark:text-green-300">
              Copy this key now — for security it won't be shown again.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <code className="flex-1 select-all break-all rounded-lg bg-white px-3 py-2 font-mono text-sm text-gray-900 ring-1 ring-green-200 dark:bg-gray-900 dark:text-gray-100 dark:ring-green-900">
                {created.key}
              </code>
              <button type="button" onClick={() => void handleCopy()} className={buttonClasses.secondary}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <button type="button" onClick={() => setCreated(null)} className="mt-3 text-sm font-medium text-green-800 hover:underline dark:text-green-300">
              I've saved it
            </button>
          </div>
        )}

        {notice && (
          <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
            {notice.text}
          </InlineAlert>
        )}

        {showForm && (
          <form onSubmit={handleCreate} noValidate className={`${cardClass} space-y-5 p-6`}>
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
            <div>
              <label htmlFor="key-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Name
              </label>
              <input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. CI pipeline"
                className={inputClass}
              />
            </div>
            <fieldset>
              <legend className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Permissions</legend>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                {SCOPE_GROUPS.map(({ label, resource }) => {
                  const read = `${resource}:read`;
                  const write = `${resource}:write`;
                  const hasWrite = (API_KEY_SCOPES as readonly string[]).includes(write);
                  return (
                    <div key={resource} className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 text-sm last:border-0 dark:border-gray-700">
                      <span className="text-gray-900 dark:text-white">{label}</span>
                      <div className="flex gap-5">
                        <label className="flex cursor-pointer items-center gap-1.5 text-gray-600 dark:text-gray-300">
                          <input type="checkbox" checked={scopes.includes(read)} onChange={() => toggleScope(read)} className="rounded border-gray-300 text-indigo-600" />
                          Read
                        </label>
                        <label className={`flex items-center gap-1.5 ${hasWrite ? 'cursor-pointer text-gray-600 dark:text-gray-300' : 'invisible'}`}>
                          <input
                            type="checkbox"
                            disabled={!hasWrite}
                            checked={scopes.includes(write)}
                            onChange={() => toggleScope(write)}
                            className="rounded border-gray-300 text-indigo-600"
                          />
                          Write
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex justify-end gap-3">
              <button type="button" className={buttonClasses.secondary} onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={buttonClasses.primary}>
                {saving ? 'Creating…' : 'Create key'}
              </button>
            </div>
          </form>
        )}

        <section className={`${cardClass} p-6`}>
          {loading ? (
            <LoadingState label="Loading API keys…" />
          ) : error ? (
            <ErrorState title="API keys couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : keys.length === 0 ? (
            <EmptyState icon={<KeyRound size={24} />} title="No API keys" message="Create a key to use the API from scripts or other tools." />
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {keys.map((key) => (
                <li key={key.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 dark:text-white">{key.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-gray-500 dark:text-gray-400">{key.key_prefix}…</p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      Created {formatDate(key.created_at)} · last used {formatDate(key.last_used_at).toLowerCase()} ·{' '}
                      {key.scopes.length} permission{key.scopes.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  {manageable && (
                    <button
                      type="button"
                      disabled={busyId === key.id}
                      onClick={() => void handleRevoke(key)}
                      className="shrink-0 text-sm font-medium text-red-600 hover:text-red-500 disabled:opacity-50"
                    >
                      Revoke
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
