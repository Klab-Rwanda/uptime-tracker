import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { useApiData } from '../../../hooks/useApiData';
import { requireOrganizationId } from '../../../services/organizationStore';
import {
  maintenanceApi,
  type ApiMaintenanceWindow,
  type MaintenanceState,
} from '../../../services/monitoringApi';
import { useAllPlatforms } from '../../platform/hooks/usePlatforms';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canEdit, canManageOrganization } from '../../client/services/organizationsService';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState, PageHeader } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';

const TABS: { value: MaintenanceState; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'active', label: 'In progress' },
  { value: 'past', label: 'Past' },
];

const STATE_BADGE: Record<MaintenanceState, string> = {
  upcoming: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  active: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  past: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

/** `<input type="datetime-local">` works in local time without a zone. */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const inHours = (hours: number) => toLocalInput(new Date(Date.now() + hours * 3_600_000).toISOString());
const formatRange = (start: string, end: string) => {
  const opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
  return `${new Date(start).toLocaleString(undefined, opts)} – ${new Date(end).toLocaleString(undefined, opts)}`;
};

interface FormState {
  id: string | null;
  name: string;
  startsAt: string;
  endsAt: string;
  monitorIds: string[];
  suppress: boolean;
}

const emptyForm = (): FormState => ({
  id: null,
  name: '',
  startsAt: inHours(24),
  endsAt: inHours(26),
  monitorIds: [],
  suppress: true,
});

const label = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';

export const MaintenancePage = () => {
  const { role } = useOrganization();
  const editable = canEdit(role);
  const deletable = canManageOrganization(role);
  const [tab, setTab] = useState<MaintenanceState>('upcoming');
  const { platforms } = useAllPlatforms();
  const platformNames = useMemo(() => new Map(platforms.map((p) => [p.id, p.name])), [platforms]);

  const { data, loading, error, reload } = useApiData(() => maintenanceApi.list(requireOrganizationId(), tab), [tab], {
    errorMessage: 'We could not load maintenance windows. Please try again.',
  });

  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const openEdit = (w: ApiMaintenanceWindow) => {
    setErrors({});
    setFormError(null);
    setForm({
      id: w.id,
      name: w.name,
      startsAt: toLocalInput(w.starts_at),
      endsAt: toLocalInput(w.ends_at),
      monitorIds: w.monitor_ids,
      suppress: w.suppress_notifications,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setFormError(null);
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Describe the maintenance, e.g. "Database upgrade".';
    if (!form.startsAt) next.startsAt = 'Choose a start time.';
    if (!form.endsAt) next.endsAt = 'Choose an end time.';
    else if (form.startsAt && new Date(form.endsAt) <= new Date(form.startsAt)) next.endsAt = 'The end must be after the start.';
    if (form.monitorIds.length === 0) next.monitorIds = 'Choose at least one affected platform.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      name: form.name.trim(),
      starts_at: new Date(form.startsAt).toISOString(),
      ends_at: new Date(form.endsAt).toISOString(),
      monitor_ids: form.monitorIds,
      suppress_notifications: form.suppress,
    };
    setSaving(true);
    try {
      if (form.id) await maintenanceApi.update(form.id, body);
      else await maintenanceApi.create(requireOrganizationId(), body);
      setNotice({ tone: 'success', text: form.id ? 'Maintenance window updated.' : 'Maintenance window scheduled.' });
      setForm(null);
      await reload();
    } catch (err) {
      const fieldErrors = getFieldErrors(err, {
        name: 'name',
        starts_at: 'startsAt',
        ends_at: 'endsAt',
        monitor_ids: 'monitorIds',
      });
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      else setFormError(getUserMessage(err, 'We could not save this maintenance window. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (w: ApiMaintenanceWindow) => {
    if (!window.confirm(`Delete "${w.name}"?`)) return;
    setBusyId(w.id);
    setNotice(null);
    try {
      await maintenanceApi.remove(w.id);
      setNotice({ tone: 'success', text: `"${w.name}" was deleted.` });
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not delete this maintenance window. Please try again.') });
    } finally {
      setBusyId(null);
    }
  };

  const fieldError = (key: string) => errors[key] && <p className="mt-1.5 text-xs text-red-600">{errors[key]}</p>;
  const windows = data ?? [];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Maintenance"
          description="Plan downtime in advance so alerts are paused and customers see it on your status page."
          actions={
            editable &&
            !form && (
              <button
                type="button"
                className={buttonClasses.primary}
                onClick={() => {
                  setErrors({});
                  setFormError(null);
                  setForm(emptyForm());
                }}
              >
                <Plus size={16} />
                Schedule maintenance
              </button>
            )
          }
        />

        {notice && (
          <div className="mb-4">
            <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
              {notice.text}
            </InlineAlert>
          </div>
        )}

        {form && (
          <form onSubmit={handleSave} noValidate className={`${cardClass} mb-6 space-y-5 p-6`}>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              {form.id ? 'Edit maintenance window' : 'Schedule maintenance'}
            </h2>
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
            <div>
              <label htmlFor="mw-name" className={label}>What's happening?</label>
              <input
                id="mw-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Database upgrade"
                className={inputClass}
              />
              {fieldError('name')}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="mw-start" className={label}>Starts</label>
                <input
                  id="mw-start"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  className={inputClass}
                />
                {fieldError('startsAt')}
              </div>
              <div>
                <label htmlFor="mw-end" className={label}>Ends</label>
                <input
                  id="mw-end"
                  type="datetime-local"
                  value={form.endsAt}
                  min={form.startsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  className={inputClass}
                />
                {fieldError('endsAt')}
              </div>
            </div>
            <fieldset>
              <legend className={label}>Affected platforms</legend>
              {platforms.length === 0 ? (
                <p className="text-sm text-gray-500">Add a platform first.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {platforms.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={form.monitorIds.includes(p.id)}
                        onChange={() =>
                          setForm({
                            ...form,
                            monitorIds: form.monitorIds.includes(p.id)
                              ? form.monitorIds.filter((id) => id !== p.id)
                              : [...form.monitorIds, p.id],
                          })
                        }
                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  ))}
                </div>
              )}
              {fieldError('monitorIds')}
            </fieldset>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.suppress}
                onChange={(e) => setForm({ ...form, suppress: e.target.checked })}
                className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                <span className="font-medium text-gray-900 dark:text-white">Pause alerts during this window</span>
                <span className="block text-gray-500 dark:text-gray-400">Failures won't email or message your team while it's running.</span>
              </span>
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" className={buttonClasses.secondary} onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={buttonClasses.primary}>
                {saving ? 'Saving…' : form.id ? 'Save changes' : 'Schedule'}
              </button>
            </div>
          </form>
        )}

        <div className={`${cardClass} p-4 sm:p-6`}>
          <div className="mb-5 flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => setTab(t.value)}
                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  tab === t.value
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingState label="Loading maintenance…" />
          ) : error ? (
            <ErrorState title="Maintenance couldn't be loaded" message={error} onRetry={() => void reload()} />
          ) : windows.length === 0 ? (
            <EmptyState
              icon={<CalendarClock size={26} />}
              title={tab === 'upcoming' ? 'Nothing scheduled' : tab === 'active' ? 'No maintenance in progress' : 'No past maintenance'}
              message={tab === 'upcoming' ? 'Schedule maintenance to pause alerts while you work.' : undefined}
            />
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {windows.map((w) => (
                <li key={w.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-gray-900 dark:text-white">{w.name}</p>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATE_BADGE[w.state]}`}>
                        {TABS.find((t) => t.value === w.state)?.label}
                      </span>
                      {w.suppress_notifications && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">Alerts paused</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">{formatRange(w.starts_at, w.ends_at)}</p>
                    <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                      {w.monitor_ids.map((id) => platformNames.get(id) ?? 'Removed platform').join(', ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-3 text-sm font-medium">
                    {editable && w.state !== 'past' && (
                      <button type="button" onClick={() => openEdit(w)} className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                        Edit
                      </button>
                    )}
                    {deletable && (
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleDelete(w)}
                        className="text-red-600 hover:text-red-500 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
