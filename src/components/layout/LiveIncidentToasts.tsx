import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, X } from 'lucide-react';
import { useRealtimeEvent } from '../../contexts/RealtimeContext';
import { LIVE, type RealtimeEvent } from '../../services/realtimeEvents';
import { hasIncidentBeenShown, markIncidentAsShown } from '../../features/logs-incidents/services/incidentNotificationState';

interface Toast {
  key: string;
  tone: 'down' | 'up' | 'ack';
  title: string;
  incidentId: string | null;
}

const AUTO_DISMISS_MS = 10_000;
const MAX_TOASTS = 4;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

const toToast = (event: RealtimeEvent): Toast => {
  const data = event.data ?? {};
  const incidentId = text(data.incident_id) ?? text(data.id);
  const subject = text(data.monitor_name) ?? text(data.title);
  const tone = event.type === 'incident.opened' ? 'down' : event.type === 'incident.resolved' ? 'up' : 'ack';
  const title =
    tone === 'down'
      ? subject ? `Incident opened: ${subject}` : 'A new incident was opened'
      : tone === 'up'
        ? subject ? `Resolved: ${subject}` : 'An incident was resolved'
        : subject ? `Acknowledged: ${subject}` : 'An incident was acknowledged';
  return { key: `${event.type}:${incidentId ?? event.timestamp ?? Date.now()}`, tone, title, incidentId };
};

const STYLES = {
  down: { box: 'border-red-200 dark:border-red-900/60', icon: 'text-red-600 dark:text-red-400', Icon: AlertCircle },
  up: { box: 'border-green-200 dark:border-green-900/60', icon: 'text-green-600 dark:text-green-400', Icon: CheckCircle2 },
  ack: { box: 'border-amber-200 dark:border-amber-900/60', icon: 'text-amber-600 dark:text-amber-400', Icon: Eye },
};

/** Pop-up alerts for incidents opened, acknowledged or resolved while the app is open. */
export const LiveIncidentToasts = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((key: string) => setToasts((prev) => prev.filter((t) => t.key !== key)), []);

  useRealtimeEvent(
    LIVE.incidents,
    (event) => {
      const incidentId = text(event.data?.incident_id) ?? text(event.data?.id);
      if (event.type === 'incident.opened' && incidentId) {
        const organizationId = event.organization_id ?? '';
        if (hasIncidentBeenShown(organizationId, incidentId)) return;
        markIncidentAsShown(organizationId, incidentId);
      }
      const toast = toToast(event);
      setToasts((prev) => [toast, ...prev.filter((t) => t.key !== toast.key)].slice(0, MAX_TOASTS));
      setTimeout(() => dismiss(toast.key), AUTO_DISMISS_MS);
    },
    { debounceMs: 0 },
  );

  if (toasts.length === 0) return null;

  return (
    <div className="dashboard-toasts pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
      {toasts.map((toast) => {
        const { box, icon, Icon } = STYLES[toast.tone];
        return (
          <div
            key={toast.key}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3 shadow-lg dark:bg-gray-800 ${box}`}
          >
            <Icon size={18} className={`mt-0.5 shrink-0 ${icon}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 dark:text-white">{toast.title}</p>
              <Link
                to={toast.incidentId ? `/incidents/${toast.incidentId}` : '/incidents'}
                onClick={() => dismiss(toast.key)}
                className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View incident
              </Link>
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.key)}
              className="rounded p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
