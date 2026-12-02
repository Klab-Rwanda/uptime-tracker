/**
 * A client groups platforms together. Backed by the API's "projects".
 */
export interface Client {
  id: string;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
  platformCount: number;
  onlineCount: number;
  offlineCount: number;
}

export interface ClientFilters {
  search?: string;
  page?: number;
  limit?: number;
}

export interface ClientListResponse {
  data: Client[];
  total: number;
  page: number;
  limit: number;
}

export interface ClientFormData {
  name: string;
}
