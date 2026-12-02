export type PlatformStatus = 'online' | 'offline' | 'pending' | 'paused' | 'maintenance';
export type MonitorType = 'http' | 'https' | 'dns' | 'tcp';

export interface Platform {
  id: string;
  name: string;
  url: string;
  type: string;
  status: PlatformStatus;
  isActive: boolean;
  clientId: string | null;
  clientName: string | null;
  monitoringInterval: number; // seconds
  timeoutSeconds: number;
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
  name: string;
  url: string;
  type: MonitorType;
  tcpPort?: number;
  clientId: string | null;
  monitoringInterval: number;
  timeoutSeconds: number;
  notificationChannelIds: string[];
}
