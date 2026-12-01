import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getValidAccessToken, getWebSocketBaseUrl } from '../services/apiClient';
import { useOrganization } from './OrganizationContext';
import { CLOSE_FORBIDDEN, CLOSE_UNAUTHORIZED, type RealtimeEvent, type RealtimeStatus } from '../services/realtimeEvents';

/**
 * Live updates over WebSocket:
 *   wss://<api>/v1/ws?token=<access_token>&organization_id=<org id>
 *
 * Events: {"type", "organization_id", "data", "timestamp"}. Types documented by
 * the backend: monitor.checked, monitor.changed, monitor.deleted,
 * incident.opened, incident.acknowledged, incident.resolved (plus "connected").
 */

type Listener = (event: RealtimeEvent) => void;

interface RealtimeContextValue {
  status: RealtimeStatus;
  subscribe: (types: readonly string[], listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(undefined);

const MIN_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { organizationId } = useOrganization();
  const [status, setStatus] = useState<RealtimeStatus>('connecting');
  const listeners = useRef(new Map<Listener, readonly string[]>());

  const subscribe = useCallback((types: readonly string[], listener: Listener) => {
    listeners.current.set(listener, types);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!organizationId) return;

    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let stopped = false;
    let denied = false;
    // If a connection is refused before opening, the token may be stale or
    // revoked; the browser hides the reason, so refresh it on the next try.
    let forceRefresh = false;

    const dispatch = (event: RealtimeEvent) => {
      if (event.organization_id && event.organization_id !== organizationId) return;
      listeners.current.forEach((types, listener) => {
        if (types.includes(event.type) || types.includes('*')) {
          try {
            listener(event);
          } catch {
            // A failing listener must not break the others.
          }
        }
      });
    };

    const scheduleRetry = () => {
      if (stopped) return;
      const delay = Math.min(MAX_RETRY_MS, MIN_RETRY_MS * 2 ** attempt) * (0.75 + Math.random() * 0.5);
      attempt += 1;
      retryTimer = setTimeout(() => void connect(), delay);
    };

    const connect = async () => {
      if (stopped) return;
      if (!navigator.onLine) {
        setStatus('offline');
        return; // the 'online' listener reconnects
      }
      setStatus('connecting');

      let token: string;
      try {
        token = await getValidAccessToken(forceRefresh);
      } catch {
        // Session ended; apiClient redirects to sign-in.
        return;
      }
      if (stopped) return;

      const url = `${getWebSocketBaseUrl()}/v1/ws?token=${encodeURIComponent(token)}&organization_id=${encodeURIComponent(organizationId)}`;
      let opened = false;
      try {
        socket = new WebSocket(url);
      } catch {
        scheduleRetry();
        return;
      }

      socket.onopen = () => {
        opened = true;
        attempt = 0;
        forceRefresh = false;
        setStatus('live');
      };
      socket.onmessage = (message) => {
        try {
          const event = JSON.parse(String(message.data)) as RealtimeEvent;
          if (event && typeof event.type === 'string') dispatch(event);
        } catch {
          // Ignore malformed messages.
        }
      };
      socket.onclose = (event) => {
        socket = null;
        if (stopped) return;
        if (event.code === CLOSE_FORBIDDEN) {
          // No access to this organization: retrying can't help. Switching
          // organization (or reloading) starts a fresh attempt.
          denied = true;
          setStatus('denied');
          return;
        }
        if (event.code === CLOSE_UNAUTHORIZED) {
          // Token rejected: refresh it before reconnecting. The usual backoff
          // still applies, so a server that keeps refusing isn't hammered. If
          // refreshing fails, apiClient ends the session and redirects to sign-in.
          forceRefresh = true;
        } else if (!opened) {
          // Older servers refuse the handshake without a code; the reason is
          // hidden from browsers, so assume the token may be stale.
          forceRefresh = true;
        }
        setStatus(navigator.onLine ? 'connecting' : 'offline');
        scheduleRetry();
      };
    };

    const reconnectNow = () => {
      if (stopped || denied || (socket && socket.readyState <= WebSocket.OPEN)) return;
      clearTimeout(retryTimer);
      attempt = 0;
      void connect();
    };
    const handleOffline = () => setStatus('offline');
    const handleVisible = () => {
      if (document.visibilityState === 'visible') reconnectNow();
    };

    window.addEventListener('online', reconnectNow);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisible);
    void connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      window.removeEventListener('online', reconnectNow);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisible);
      if (socket) {
        socket.onclose = null;
        socket.close(1000, 'organization changed');
      }
    };
  }, [organizationId]);

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

const NOOP_CONTEXT: RealtimeContextValue = { status: 'offline', subscribe: () => () => undefined };

/** Live-updates status and subscription. Safe to call outside the provider (no-op). */
export function useRealtime(): RealtimeContextValue {
  return useContext(RealtimeContext) ?? NOOP_CONTEXT;
}

/**
 * Calls `onEvent` for matching events. Bursts are coalesced: the callback runs
 * at most once per `debounceMs` with the latest event.
 */
export function useRealtimeEvent(
  types: readonly string[],
  onEvent: (event: RealtimeEvent) => void,
  options: { debounceMs?: number; filter?: (event: RealtimeEvent) => boolean; enabled?: boolean } = {},
) {
  const { subscribe } = useRealtime();
  const { debounceMs = 750, enabled = true } = options;
  const handler = useRef(onEvent);
  const filter = useRef(options.filter);
  handler.current = onEvent;
  filter.current = options.filter;
  const typesKey = types.join('|');

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let latest: RealtimeEvent | null = null;
    const unsubscribe = subscribe(typesKey.split('|'), (event) => {
      if (filter.current && !filter.current(event)) return;
      latest = event;
      if (debounceMs <= 0) return handler.current(event);
      clearTimeout(timer);
      timer = setTimeout(() => latest && handler.current(latest), debounceMs);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe, typesKey, debounceMs, enabled]);
}
