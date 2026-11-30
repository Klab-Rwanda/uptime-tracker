import { monitorsApi } from '../../../services/monitoringApi';
import type {
  CheckResult,
  PlatformAvailability,
  PlatformMetrics,
  PlatformMonitoringHistory,
} from '../types/platformDetails.types';

export interface PlatformCheckSummary {
  history: PlatformMonitoringHistory[];
  metrics: PlatformMetrics;
  availability: PlatformAvailability;
}

const toResult = (status: string): CheckResult => (status === 'up' || status === 'down' ? status : 'pending');

/**
 * Loads the most recent checks for a platform and derives metrics from them.
 * All numbers come straight from the API's heartbeat records.
 */
export const platformDetailsService = {
  async getCheckSummary(platformId: string, limit = 100): Promise<PlatformCheckSummary> {
    const response = await monitorsApi.heartbeats(platformId, { limit });
    const history: PlatformMonitoringHistory[] = response.data
      .map((hb) => ({
        id: hb.id,
        timestamp: hb.checked_at,
        status: toResult(hb.status),
        responseTime: hb.response_time_ms,
        message: hb.message,
      }))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const decided = history.filter((h) => h.status !== 'pending');
    const successful = decided.filter((h) => h.status === 'up');
    const timings = history.map((h) => h.responseTime).filter((t): t is number => typeof t === 'number');

    return {
      history,
      metrics: {
        uptimePercentage: decided.length ? Math.round((successful.length / decided.length) * 1000) / 10 : null,
        averageResponseTime: timings.length ? Math.round(timings.reduce((a, b) => a + b, 0) / timings.length) : null,
        currentResponseTime: history[0]?.responseTime ?? null,
        sampleSize: decided.length,
      },
      availability: {
        lastCheck: history[0]?.timestamp ?? null,
        lastSuccessfulCheck: successful[0]?.timestamp ?? null,
        totalChecks: decided.length,
        successfulChecks: successful.length,
        failedChecks: decided.length - successful.length,
      },
    };
  },
};
