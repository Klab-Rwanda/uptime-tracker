/**
 * Logs are individual check results (heartbeats) recorded by the monitoring
 * service. Incidents are opened automatically when a platform goes down.
 */

export type LogLevel = 'INFO' | 'WARNING' | 'ERROR';

export interface Log {
  id: string;
  timestamp: string;
  platformId: string;
  platformName: string | null;
  level: LogLevel;
  result: 'up' | 'down' | 'pending';
  message: string;
  responseTime: number | null;
}

export interface LogFilters {
  search?: string;
  level?: LogLevel;
  platformId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface LogListResponse {
  data: Log[];
  total: number;
  page: number;
  limit: number;
}

export type IncidentStatus = 'open' | 'acknowledged' | 'resolved';

export interface Incident {
  id: string;
  title: string;
  cause: string | null;
  platformId: string | null;
  projectId?: string | null;
  platformName: string | null;
  status: IncidentStatus;
  startTime: string;
  acknowledgedTime: string | null;
  recoveryTime: string | null;
  /** Seconds between start and recovery (or now, if still ongoing). */
  duration: number;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentEvent {
  id: string;
  type: string;
  message: string | null;
  createdAt: string;
}

export interface IncidentDetail extends Incident {
  timeline: IncidentEvent[];
}

export interface IncidentFilters {
  search?: string;
  status?: IncidentStatus;
  platformId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface IncidentListResponse {
  data: Incident[];
  total: number;
  page: number;
  limit: number;
}
