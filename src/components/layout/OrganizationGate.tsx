import { useState, type FormEvent, type ReactNode } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { getUserMessage } from '../../services/apiClient';
import { ErrorState, InlineAlert, LoadingState } from '../ui/Feedback';
import { buttonClasses, inputClass } from '../ui/styles';

/**
 * Ensures an organization is selected before rendering workspace pages.
 * Shows a create-organization screen for brand-new accounts.
 */
export const OrganizationGate = ({ children }: { children: ReactNode }) => {
  const { organizationId, loading, error, reload, createOrganization } = useOrganization();
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  if (loading && !organizationId) return <LoadingState label="Loading your workspace…" />;

  if (error && !organizationId) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <ErrorState title="We couldn't load your workspace" message={error} onRetry={() => void reload()} />
      </div>
    );
  }

  if (organizationId) return <>{children}</>;

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setCreateError('Enter a name for your organization.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      await createOrganization(trimmed);
      setName('');
    } catch (err) {
      setCreateError(getUserMessage(err, 'We could not create your organization. Please try again.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300">
          <Building2 size={22} />
        </div>
        <h1 className="mt-5 text-xl font-bold text-gray-900 dark:text-white">Create your organization</h1>
        <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
          Your organization holds your platforms, clients, incidents and team. You can invite teammates once it's
          set up.
        </p>
        {createError && (
          <div className="mt-5">
            <InlineAlert tone="error">{createError}</InlineAlert>
          </div>
        )}
        <form onSubmit={handleCreate} className="mt-6 flex flex-col gap-3 sm:flex-row" noValidate>
          <label htmlFor="new-organization" className="sr-only">
            Organization name
          </label>
          <input
            id="new-organization"
            autoFocus
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setCreateError(null);
            }}
            placeholder="e.g. Acme Inc."
            className={`${inputClass} flex-1`}
          />
          <button type="submit" disabled={creating} className={buttonClasses.primary}>
            <Plus size={16} />
            {creating ? 'Creating…' : 'Create organization'}
          </button>
        </form>
      </div>
    </div>
  );
};
