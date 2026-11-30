import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';

export const LoadingState = ({ label = 'Loading…' }: { label?: string }) => (
  <div className="flex min-h-[40vh] items-center justify-center px-4" role="status" aria-live="polite">
    <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
      <Loader2 size={18} className="animate-spin text-indigo-600" />
      {label}
    </div>
  </div>
);

export const ErrorState = ({
  title = 'Something went wrong',
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) => (
  <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30" role="alert">
    <div className="flex items-start gap-3">
      <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-red-800 dark:text-red-300">{title}</h3>
        <p className="mt-1 text-sm text-red-700 dark:text-red-400">{message}</p>
        {(onRetry || action) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-red-700 shadow-sm ring-1 ring-red-200 transition hover:bg-red-50 dark:bg-transparent dark:text-red-300 dark:ring-red-800"
              >
                <RefreshCw size={14} />
                Try again
              </button>
            )}
            {action}
          </div>
        )}
      </div>
    </div>
  </div>
);

export const EmptyState = ({
  icon,
  title,
  message,
  action,
}: {
  icon?: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}) => (
  <div className="rounded-xl border border-dashed border-gray-300 px-6 py-10 text-center dark:border-gray-600">
    {icon && <div className="mx-auto mb-3 flex justify-center text-gray-400">{icon}</div>}
    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{title}</p>
    {message && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{message}</p>}
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

const ALERT_STYLES = {
  error: {
    box: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300',
    Icon: AlertCircle,
  },
  success: {
    box: 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300',
    Icon: CheckCircle2,
  },
  info: {
    box: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300',
    Icon: Info,
  },
} as const;

export const InlineAlert = ({
  tone,
  children,
  onDismiss,
}: {
  tone: keyof typeof ALERT_STYLES;
  children: ReactNode;
  onDismiss?: () => void;
}) => {
  const { box, Icon } = ALERT_STYLES[tone];
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${box}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={15} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-xs font-medium opacity-70 hover:opacity-100">
          Dismiss
        </button>
      )}
    </div>
  );
};

export const PageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h1>
      {description && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);
