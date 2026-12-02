import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { PlatformFormData } from '../types/platform.types';
import { INTERVAL_OPTIONS, TIMEOUT_OPTIONS, validatePlatformForm } from '../utils/platform.utils';
import { ClientSelect } from './ClientSelect';
import { useChannels } from '../../notifications/hooks/useChannels';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';

interface PlatformFormProps {
  initialData?: Partial<PlatformFormData>;
  submitLabel?: string;
  onSubmit: (data: PlatformFormData) => Promise<void>;
  onCancel: () => void;
  requireProject?: boolean;
}

const API_FIELD_MAP = {
  name: 'name',
  target: 'url',
  interval_seconds: 'monitoringInterval',
  timeout_seconds: 'timeoutSeconds',
  project_id: 'clientId',
};

const withCurrent = (options: { value: number; label: string }[], current: number, unit: string) =>
  options.some((o) => o.value === current) ? options : [...options, { value: current, label: `${current} ${unit}` }];

export const PlatformForm = ({ initialData, submitLabel = 'Save monitor', onSubmit, onCancel, requireProject = false }: PlatformFormProps) => {
  const [formData, setFormData] = useState<PlatformFormData>({
    name: initialData?.name ?? '',
    url: initialData?.url ?? '',
    type: initialData?.type ?? 'http',
    tcpPort: initialData?.tcpPort ?? 443,
    clientId: initialData?.clientId ?? null,
    monitoringInterval: initialData?.monitoringInterval ?? 60,
    timeoutSeconds: initialData?.timeoutSeconds ?? 10,
    notificationChannelIds: initialData?.notificationChannelIds ?? [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { channels, loading: channelsLoading } = useChannels();

  const update = <K extends keyof PlatformFormData>(field: K, value: PlatformFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleChannel = (id: string) =>
    update(
      'notificationChannelIds',
      formData.notificationChannelIds.includes(id)
        ? formData.notificationChannelIds.filter((c) => c !== id)
        : [...formData.notificationChannelIds, id],
    );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const { valid, errors: validationErrors } = validatePlatformForm(formData);
    if (requireProject && !formData.clientId) validationErrors.project_id = 'Select a project for this monitor.';
    setErrors(validationErrors);
    if (!valid || (requireProject && !formData.clientId)) return;

    setSaving(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      const fieldErrors = getFieldErrors(err, API_FIELD_MAP);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        setFormError('Please fix the highlighted fields.');
      } else {
        setFormError(getUserMessage(err, 'We could not save this platform. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = (field: string) =>
    `${inputClass} ${errors[field] ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label htmlFor="platform-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Name
          </label>
          <input
            id="platform-name"
            type="text"
            value={formData.name}
            onChange={(e) => update('name', e.target.value)}
            className={fieldClass('name')}
            placeholder="Marketing website"
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="monitor-type" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Monitor type</label>
          <select id="monitor-type" value={formData.type} disabled={Boolean(initialData?.type)} onChange={(e) => update('type', e.target.value as PlatformFormData['type'])} className={selectClass}>
            <option value="http">URL (HTTP)</option><option value="https">URL (HTTPS)</option><option value="dns">DNS</option><option value="tcp">TCP</option>
          </select>
        </div>
      </div>

      <div className={formData.type === 'tcp' ? 'grid gap-6 sm:grid-cols-2' : ''}>
        <div>
          <label htmlFor="platform-url" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            {formData.type === 'http' || formData.type === 'https' ? 'Full address to check' : 'Hostname'}
          </label>
          <input
            id="platform-url"
            type={formData.type === 'http' || formData.type === 'https' ? 'url' : 'text'}
            inputMode={formData.type === 'http' || formData.type === 'https' ? 'url' : 'text'}
            value={formData.url}
            onChange={(e) => update('url', e.target.value)}
            className={fieldClass('url')}
            placeholder={formData.type === 'http' ? 'http://example.com' : formData.type === 'https' ? 'https://example.com' : 'example.com'}
            aria-invalid={!!errors.url}
          />
          {errors.url && <p className="mt-1.5 text-xs text-red-600">{errors.url}</p>}
        </div>
        {formData.type === 'tcp' && <div>
          <label htmlFor="tcp-port" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Port</label>
          <input id="tcp-port" type="number" min="1" max="65535" value={formData.tcpPort ?? ''} onChange={(e) => update('tcpPort', Number(e.target.value))} className={fieldClass('tcpPort')} aria-invalid={!!errors.tcpPort} />
          {errors.tcpPort && <p className="mt-1.5 text-xs text-red-600">{errors.tcpPort}</p>}
        </div>}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div>
          <label htmlFor="platform-interval" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Check frequency
          </label>
          <select
            id="platform-interval"
            value={formData.monitoringInterval}
            onChange={(e) => update('monitoringInterval', Number(e.target.value))}
            className={selectClass}
          >
            {withCurrent(INTERVAL_OPTIONS, formData.monitoringInterval, 'seconds').map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {errors.monitoringInterval && <p className="mt-1.5 text-xs text-red-600">{errors.monitoringInterval}</p>}
        </div>

        <div>
          <label htmlFor="platform-timeout" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Timeout
          </label>
          <select
            id="platform-timeout"
            value={formData.timeoutSeconds}
            onChange={(e) => update('timeoutSeconds', Number(e.target.value))}
            className={selectClass}
          >
            {withCurrent(TIMEOUT_OPTIONS, formData.timeoutSeconds, 'seconds').map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {errors.timeoutSeconds && <p className="mt-1.5 text-xs text-red-600">{errors.timeoutSeconds}</p>}
        </div>

        <div>
          <ClientSelect id="platform-client" value={formData.clientId} onChange={(v) => update('clientId', v)} label="Project" required={requireProject} />
          {errors.project_id && <p className="mt-1.5 text-xs text-red-600">{errors.project_id}</p>}
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Send alerts to</legend>
        {channelsLoading ? (
          <p className="text-sm text-gray-500">Loading alert channels…</p>
        ) : channels.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No alert channels yet.{' '}
            <Link to="/notifications/preferences" className="font-medium text-indigo-600 hover:text-indigo-500">
              Set one up
            </Link>{' '}
            to get emailed or messaged when this platform goes down.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {channels.map((channel) => (
              <label
                key={channel.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/40"
              >
                <input
                  type="checkbox"
                  checked={formData.notificationChannelIds.includes(channel.id)}
                  onChange={() => toggleChannel(channel.id)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-gray-900 dark:text-white">{channel.name}</span>
                  <span className="block truncate text-xs capitalize text-gray-500">{channel.type}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6 dark:border-gray-700">
        <button type="button" onClick={onCancel} className={buttonClasses.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={buttonClasses.primary}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};
