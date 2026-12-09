import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CheckType, PlatformFormData } from '../types/platform.types';
import { CHECK_TYPES, INTERVAL_OPTIONS, TIMEOUT_OPTIONS, validatePlatformForm } from '../utils/platform.utils';
import { ClientSelect } from './ClientSelect';
import { useChannels } from '../../notifications/hooks/useChannels';
import { useOrganizationOwnerEmail } from '../../notifications/hooks/useOrganizationOwnerEmail';
import { notificationsService } from '../../notifications/services/notificationsService';
import { getFieldErrors, getUserMessage } from '../../../services/apiClient';
import { InlineAlert } from '../../../components/ui/Feedback';
import { buttonClasses, inputClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';

interface PlatformFormProps {
  initialData?: Partial<PlatformFormData>;
  /** The check type can't be changed after creation. */
  lockCheckType?: boolean;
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
  project_id: 'project_id',
  retries: 'retries',
  retry_interval_seconds: 'retryIntervalSeconds',
  accepted_status_codes: 'acceptedStatusCodes',
  expected_keyword: 'expectedKeyword',
  method: 'method',
  // TCP/DNS target errors come back without a field name.
  '': 'url',
};

const ADVANCED_FIELDS = ['retries', 'retryIntervalSeconds', 'acceptedStatusCodes', 'expectedKeyword', 'method'];

const RETRY_INTERVAL_OPTIONS = [10, 30, 60, 120, 300].map((v) => ({
  value: v,
  label: v < 60 ? `${v} seconds` : `${v / 60} minute${v === 60 ? '' : 's'}`,
}));

const label = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';

const withCurrent = (options: { value: number; label: string }[], current: number, unit: string) =>
  options.some((o) => o.value === current) ? options : [...options, { value: current, label: `${current} ${unit}` }];

export const PlatformForm = ({
  initialData,
  lockCheckType = false,
  submitLabel = 'Save monitor',
  onSubmit,
  onCancel,
  requireProject = false,
}: PlatformFormProps) => {
  const [formData, setFormData] = useState<PlatformFormData>({
    name: initialData?.name ?? '',
    url: initialData?.url ?? '',
    clientId: initialData?.clientId ?? null,
    monitoringInterval: initialData?.monitoringInterval ?? 60,
    timeoutSeconds: initialData?.timeoutSeconds ?? 10,
    notificationChannelIds: initialData?.notificationChannelIds ?? [],
    checkType: initialData?.checkType ?? 'http',
    retries: initialData?.retries ?? 2,
    retryIntervalSeconds: initialData?.retryIntervalSeconds ?? 30,
    method: initialData?.method ?? 'GET',
    acceptedStatusCodes: initialData?.acceptedStatusCodes ?? '',
    expectedKeyword: initialData?.expectedKeyword ?? '',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const typeInfo = CHECK_TYPES.find((t) => t.value === formData.checkType) ?? CHECK_TYPES[0];
  const isHttp = formData.checkType === 'http';
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { channels, loading: channelsLoading } = useChannels();
  const ownerEmail = useOrganizationOwnerEmail();
  const hasInitialData = Boolean(initialData);
  const initialNotificationChannelIds = initialData?.notificationChannelIds;
  const [emailEnabled, setEmailEnabled] = useState(!hasInitialData);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const emailSettingsInitialized = useRef(false);

  useEffect(() => {
    if (channelsLoading) return;
    const selectedEmail = channels.find((channel) => channel.type === 'email' && initialNotificationChannelIds?.includes(channel.id));
    if (!emailSettingsInitialized.current) {
      if (hasInitialData) setEmailEnabled(Boolean(selectedEmail));
      emailSettingsInitialized.current = true;
    }
    if (!emailTouched) setEmailRecipient(selectedEmail?.destination ?? ownerEmail);
  }, [channels, channelsLoading, emailTouched, hasInitialData, initialNotificationChannelIds, ownerEmail]);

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
    if (validationErrors.acceptedStatusCodes) setShowAdvanced(true);
    if (!valid || (requireProject && !formData.clientId)) return;
    const emailChannels = channels.filter((channel) => channel.type === 'email');
    const selectedEmailChannels = emailChannels.filter((channel) => formData.notificationChannelIds.includes(channel.id));
    const preserveSavedEmailChannels = emailEnabled && !emailTouched && selectedEmailChannels.length > 0;
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRecipient.trim());
    if (emailEnabled && !preserveSavedEmailChannels && !validEmail) {
      setErrors((previous) => ({ ...previous, emailRecipient: 'Enter a valid email address.' }));
      return;
    }

    setSaving(true);
    try {
      const notificationChannelIds = formData.notificationChannelIds.filter((id) => !emailChannels.some((channel) => channel.id === id));
      if (emailEnabled) {
        if (selectedEmailChannels.length > 0 && !emailTouched) {
          notificationChannelIds.push(...selectedEmailChannels.map((channel) => channel.id));
        } else {
          const matchingEmail = selectedEmailChannels.find((channel) => channel.destination?.toLowerCase() === emailRecipient.trim().toLowerCase());
          const emailChannel = matchingEmail ?? await notificationsService.getOrCreateEmailChannel(emailRecipient);
          notificationChannelIds.push(emailChannel.id);
        }
      }
      await onSubmit({ ...formData, notificationChannelIds });
    } catch (err) {
      const fieldErrors = getFieldErrors(err, API_FIELD_MAP);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).some((f) => ADVANCED_FIELDS.includes(f))) setShowAdvanced(true);
        setFormError('Please fix the highlighted fields.');
      } else {
        setFormError(getUserMessage(err, 'We could not save this monitor. Please try again.'));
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

      <fieldset>
        <legend className={label}>What should we check?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {CHECK_TYPES.map((t) => {
            const selected = formData.checkType === t.value;
            const locked = lockCheckType && !selected;
            return (
              <label
                key={t.value}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-200'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700/40'
                } ${locked ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
              >
                <input
                  type="radio"
                  name="check-type"
                  value={t.value}
                  checked={selected}
                  disabled={locked}
                  onChange={() => {
                    update('checkType', t.value as CheckType);
                    update('url', '');
                  }}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                {t.label}
              </label>
            );
          })}
        </div>
        {lockCheckType && (
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            The check type can't be changed. Create a new monitor to use a different type.
          </p>
        )}
      </fieldset>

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
          <label htmlFor="platform-url" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            {typeInfo.targetLabel}
          </label>
          <input
            id="platform-url"
            type={isHttp ? 'url' : 'text'}
            inputMode={isHttp ? 'url' : 'text'}
            autoCapitalize="none"
            spellCheck={false}
            value={formData.url}
            onChange={(e) => update('url', e.target.value)}
            className={fieldClass('url')}
            placeholder={typeInfo.placeholder}
            aria-invalid={!!errors.url}
          />
          {errors.url ? (
            <p className="mt-1.5 text-xs text-red-600">{errors.url}</p>
          ) : (
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{typeInfo.hint}</p>
          )}
        </div>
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

      <div className="rounded-lg border border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Advanced settings
          <ChevronDown size={16} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>
        {showAdvanced && (
          <div className="grid gap-5 border-t border-gray-200 p-4 dark:border-gray-700 md:grid-cols-2">
            <div>
              <label htmlFor="platform-retries" className={label}>Retries before marking down</label>
              <select
                id="platform-retries"
                value={formData.retries}
                onChange={(e) => update('retries', Number(e.target.value))}
                className={selectClass}
              >
                {[0, 1, 2, 3, 5].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'None (alert on first failure)' : `${n} ${n === 1 ? 'retry' : 'retries'}`}
                  </option>
                ))}
              </select>
              {errors.retries && <p className="mt-1.5 text-xs text-red-600">{errors.retries}</p>}
            </div>
            <div>
              <label htmlFor="platform-retry-interval" className={label}>Time between retries</label>
              <select
                id="platform-retry-interval"
                value={formData.retryIntervalSeconds}
                onChange={(e) => update('retryIntervalSeconds', Number(e.target.value))}
                disabled={formData.retries === 0}
                className={selectClass}
              >
                {withCurrent(RETRY_INTERVAL_OPTIONS, formData.retryIntervalSeconds, 'seconds').map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {isHttp && (
              <>
                <div>
                  <label htmlFor="platform-method" className={label}>Request method</label>
                  <select
                    id="platform-method"
                    value={formData.method}
                    onChange={(e) => update('method', e.target.value)}
                    className={selectClass}
                  >
                    <option value="GET">GET</option>
                    <option value="HEAD">HEAD (faster, no page body)</option>
                  </select>
                  {formData.method === 'HEAD' && formData.expectedKeyword.trim() !== '' && (
                    <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                      HEAD requests have no page body, so the text check below won't work.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="platform-codes" className={label}>Accepted status codes</label>
                  <input
                    id="platform-codes"
                    value={formData.acceptedStatusCodes}
                    onChange={(e) => update('acceptedStatusCodes', e.target.value)}
                    placeholder="200 (default)"
                    className={fieldClass('acceptedStatusCodes')}
                  />
                  {errors.acceptedStatusCodes ? (
                    <p className="mt-1.5 text-xs text-red-600">{errors.acceptedStatusCodes}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Separate with commas, e.g. 200, 204. Leave empty for 200.</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="platform-keyword" className={label}>
                    Page must contain <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <input
                    id="platform-keyword"
                    value={formData.expectedKeyword}
                    onChange={(e) => update('expectedKeyword', e.target.value)}
                    placeholder="e.g. Welcome"
                    className={fieldClass('expectedKeyword')}
                  />
                  {errors.expectedKeyword ? (
                    <p className="mt-1.5 text-xs text-red-600">{errors.expectedKeyword}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                      Marks the platform down if this text is missing. Catches error pages that still return 200.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Send alerts to</legend>
        <div className="mb-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-gray-900 dark:text-white">
            <input type="checkbox" checked={emailEnabled} onChange={(event) => setEmailEnabled(event.target.checked)} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            Email
          </label>
          {emailEnabled && <div className="mt-3">
            <label htmlFor="monitor-alert-email" className="mb-1.5 block text-sm text-gray-700 dark:text-gray-300">Alert email</label>
            <input id="monitor-alert-email" type="email" value={emailRecipient} onChange={(event) => { setEmailRecipient(event.target.value); setEmailTouched(true); setErrors((previous) => ({ ...previous, emailRecipient: '' })); }} className={inputClass} required aria-invalid={Boolean(errors.emailRecipient)} />
            {errors.emailRecipient && <p className="mt-1 text-xs text-red-600">{errors.emailRecipient}</p>}
          </div>}
        </div>
        {channelsLoading ? (
          <p className="text-sm text-gray-500">Loading alert channels…</p>
        ) : channels.every((channel) => channel.type === 'email') ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No other alert channels yet.{' '}
            <Link to="/notifications/preferences" className="font-medium text-indigo-600 hover:text-indigo-500">
              Set one up
            </Link>{' '}
            to get emailed or messaged when this platform goes down.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {channels.filter((channel) => channel.type !== 'email').map((channel) => (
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
