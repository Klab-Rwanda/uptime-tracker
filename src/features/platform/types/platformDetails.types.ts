export type CheckResult = 'up' | 'down' | 'pending';

/** One check (heartbeat) result for a platform. */
export interface PlatformMonitoringHistory {
  id: string;
  timestamp: string;
  status: CheckResult;
  responseTime: number | null;
  message: string | null;
}

/** Metrics computed from the most recent checks returned by the API. */
export interface PlatformMetrics {
  /** Share of successful checks (0-100) over `sampleSize` checks, or null with no data. */
  uptimePercentage: number | null;
  averageResponseTime: number | null;
  currentResponseTime: number | null;
  sampleSize: number;
}

export interface PlatformAvailability {
  lastCheck: string | null;
  lastSuccessfulCheck: string | null;
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
}
