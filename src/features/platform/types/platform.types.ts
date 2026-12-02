export type PlatformStatus = 'online' | 'offline' | 'pending' | 'paused' | 'maintenance';

/** How a platform is checked. HTTP covers both http:// and https:// URLs. */
export type CheckType = 'http' | 'tcp' | 'dns';

export interface Platform {
  id: string;
  name: string;
  url: string;
  type: string;
  checkType: CheckType;
  status: PlatformStatus;
  isActive: boolean;
  clientId: string | null;
  clientName: string | null;
  monitoringInterval: number; // seconds
  timeoutSeconds: number;
  retries: number;
  retryIntervalSeconds: number;
  method: string | null;
  acceptedStatusCodes: number[] | null;
  expectedKeyword: string | null;
  notificationChannelIds: string[];
  lastChecked: string | null;
  responseTime: number | null; // ms
  createdAt: string;
  updatedAt: string;
}

export interface PlatformFilters {
  search?: string;
  status?: PlatformStatus;
  /** A client (project) id, or `'none'` for platforms without a client. */
  clientId?: string | 'none' | null;
  page?: number;
  limit?: number;
}

export interface PlatformListResponse {
  data: Platform[];
  total: number;
  page: number;
  limit: number;
}

export interface PlatformFormData {
  checkType: CheckType;
  name: string;
  /** URL for HTTP, host:port for TCP, domain for DNS. */
  url: string;
  clientId: string | null;
  monitoringInterval: number;
  timeoutSeconds: number;
  notificationChannelIds: string[];
  retries: number;
  retryIntervalSeconds: number;
  method: string;
  /** Comma-separated, e.g. "200, 201". Empty means the backend default. */
  acceptedStatusCodes: string;
  expectedKeyword: string;
}
