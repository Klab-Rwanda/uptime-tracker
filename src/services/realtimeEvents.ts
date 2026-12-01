/** Live-update event types and helpers shared by the realtime provider and pages. */

export type RealtimeEventType =
  | 'connected'
  | 'monitor.checked'
  | 'monitor.changed'
  | 'monitor.deleted'
  | 'incident.opened'
  | 'incident.acknowledged'
  | 'incident.resolved';

export interface RealtimeEvent {
  type: RealtimeEventType | string;
  organization_id?: string;
  data?: Record<string, unknown>;
  timestamp?: string;
}

/** "live" = connected; "connecting" = first attempt or retrying; "offline" = no network. */
export type RealtimeStatus = 'connecting' | 'live' | 'offline' | 'denied';

/** Close codes sent by the server when it refuses a connection. */
export const CLOSE_UNAUTHORIZED = 4401; // token invalid/expired: refresh, then reconnect
export const CLOSE_FORBIDDEN = 4403; // no access to this organization: don't retry

/** Groups of event types that pages commonly refresh on. */
export const LIVE = {
  monitors: ['monitor.checked', 'monitor.changed', 'monitor.deleted'],
  monitorConfig: ['monitor.changed', 'monitor.deleted'],
  checks: ['monitor.checked'],
  incidents: ['incident.opened', 'incident.acknowledged', 'incident.resolved'],
  everything: [
    'monitor.checked',
    'monitor.changed',
    'monitor.deleted',
    'incident.opened',
    'incident.acknowledged',
    'incident.resolved',
  ],
} as const;

/** True when the event is about the given monitor. */
export const isAboutMonitor = (monitorId: string) => (event: RealtimeEvent) =>
  event.data?.monitor_id === monitorId || event.data?.id === monitorId;

/** True when the event is about the given incident. */
export const isAboutIncident = (incidentId: string) => (event: RealtimeEvent) =>
  event.data?.incident_id === incidentId || event.data?.id === incidentId;
