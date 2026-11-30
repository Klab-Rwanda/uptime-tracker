import { useState, type FormEvent } from 'react';
import { Hash, Mail, Plus, Send, Trash2, Webhook } from 'lucide-react';
import { useChannels } from '../hooks/useChannels';
import { notificationsService } from '../services/notificationsService';
import type { ChannelFormData, ChannelType, NotificationChannel } from '../types/notifications.types';
import { CHANNEL_TYPE_LABELS } from '../utils/notifications.utils';
import { useOrganization } from '../../../contexts/OrganizationContext';
import { canManageOrganization } from '../../client/services/organizationsService';
import { getUserMessage } from '../../../services/apiClient';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '../../../components/ui/Feedback';
import { buttonClasses, cardClass, inputClass } from '../../../components/ui/styles';
import { selectClass } from '../../../components/ui/Pagination';

const ICONS: Record<string, typeof Mail> = { email: Mail, slack: Hash, webhook: Webhook };

const DESTINATION: Record<ChannelType, { label: string; placeholder: string; type: string }> = {
  email: { label: 'Email address', placeholder: 'alerts@yourcompany.com', type: 'email' },
  slack: { label: 'Slack incoming webhook URL', placeholder: 'https://hooks.slack.com/services/…', type: 'url' },
  webhook: { label: 'Webhook URL', placeholder: 'https://example.com/uptime-webhook', type: 'url' },
};

const EMPTY_FORM: ChannelFormData = { name: '', type: 'email', destination: '' };

/**
 * Manage where alerts are delivered. Attach channels to platforms from the
 * platform form to start receiving alerts.
 */
export const NotificationPreferences = () => {
  const { role } = useOrganization();
  const manageable = canManageOrganization(role) || role === 'editor';
  const { channels, loading, error, reload } = useChannels();

  const [form, setForm] = useState<ChannelFormData>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const channel = await notificationsService.createChannel(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      setNotice({ tone: 'success', text: `"${channel.name}" was added. Attach it to platforms to receive alerts.` });
      await reload();
    } catch (err) {
      setFormError(getUserMessage(err, 'We could not add this channel. Please check the details and try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (channel: NotificationChannel) => {
    setBusyId(channel.id);
    setNotice(null);
    try {
      const result = await notificationsService.testChannel(channel.id);
      setNotice({ tone: result.ok ? 'success' : 'error', text: result.message });
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not send a test alert. Please try again.') });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (channel: NotificationChannel) => {
    if (!window.confirm(`Remove "${channel.name}"? Platforms using it will stop sending alerts there.`)) return;
    setBusyId(channel.id);
    setNotice(null);
    try {
      await notificationsService.deleteChannel(channel.id);
      setNotice({ tone: 'success', text: `"${channel.name}" was removed.` });
      await reload();
    } catch (err) {
      setNotice({ tone: 'error', text: getUserMessage(err, 'We could not remove this channel. Please try again.') });
    } finally {
      setBusyId(null);
    }
  };

  const destination = DESTINATION[form.type];

  return (
    <div className="space-y-4">
      {notice && (
        <InlineAlert tone={notice.tone} onDismiss={() => setNotice(null)}>
          {notice.text}
        </InlineAlert>
      )}

      <section className={`${cardClass} p-6`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Alert channels</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Where we send downtime and recovery alerts.
            </p>
          </div>
          {manageable && !showForm && (
            <button type="button" onClick={() => setShowForm(true)} className={buttonClasses.primary}>
              <Plus size={16} />
              Add channel
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleCreate} noValidate className="mb-6 space-y-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="channel-type" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Type
                </label>
                <select
                  id="channel-type"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as ChannelType, destination: '' }))}
                  className={selectClass}
                >
                  <option value="email">Email</option>
                  <option value="slack">Slack</option>
                  <option value="webhook">Webhook</option>
                </select>
              </div>
              <div>
                <label htmlFor="channel-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Name
                </label>
                <input
                  id="channel-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. On-call team"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="channel-destination" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {destination.label}
              </label>
              <input
                id="channel-destination"
                type={destination.type}
                value={form.destination}
                onChange={(e) => setForm((f) => ({ ...f, destination: e.target.value }))}
                placeholder={destination.placeholder}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={buttonClasses.secondary}
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                  setFormError(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={buttonClasses.primary}>
                {saving ? 'Adding…' : 'Add channel'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <LoadingState label="Loading channels…" />
        ) : error ? (
          <ErrorState title="Channels couldn't be loaded" message={error} onRetry={() => void reload()} />
        ) : channels.length === 0 ? (
          <EmptyState
            icon={<Mail size={24} />}
            title="No alert channels yet"
            message="Add an email address, Slack channel or webhook to be told the moment a platform goes down."
          />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {channels.map((channel) => {
              const Icon = ICONS[channel.type] ?? Send;
              return (
                <li key={channel.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{channel.name}</p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {CHANNEL_TYPE_LABELS[channel.type] ?? channel.type}
                      {channel.destination ? ` · ${channel.destination}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-sm font-medium">
                    <button
                      type="button"
                      disabled={busyId === channel.id}
                      onClick={() => void handleTest(channel)}
                      className="text-indigo-600 hover:text-indigo-500 disabled:opacity-50 dark:text-indigo-400"
                    >
                      {busyId === channel.id ? 'Sending…' : 'Send test'}
                    </button>
                    {manageable && (
                      <button
                        type="button"
                        disabled={busyId === channel.id}
                        onClick={() => void handleDelete(channel)}
                        className="text-red-600 hover:text-red-500 disabled:opacity-50"
                        aria-label={`Remove ${channel.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Tip: choose which channels each platform alerts in the platform's <span className="font-medium">Edit</span> screen.
      </p>
    </div>
  );
};
