import { useRealtime } from '../../contexts/RealtimeContext';

const STATES = {
  live: { label: 'Live', dot: 'bg-green-500', title: 'Receiving live updates' },
  connecting: { label: 'Connecting', dot: 'bg-amber-400 animate-pulse', title: 'Connecting to live updates. Refresh pages manually meanwhile.' },
  offline: { label: 'Offline', dot: 'bg-gray-400', title: "You're offline. Live updates resume when your connection returns." },
  denied: {
    label: 'Not live',
    dot: 'bg-gray-400',
    title: "Live updates aren't available for your account in this organization. Use Refresh to see the latest data.",
  },
};

/** Small pill showing whether live updates are flowing. */
export const LiveStatusIndicator = () => {
  const { status } = useRealtime();
  const state = STATES[status];
  return (
    <span
      className="hidden items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300 sm:inline-flex"
      title={state.title}
      role="status"
    >
      <span className={`h-2 w-2 rounded-full ${state.dot}`} />
      {state.label}
    </span>
  );
};
