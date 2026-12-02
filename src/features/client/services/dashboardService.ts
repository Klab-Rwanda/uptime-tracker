import { requireOrganizationId } from '../../../services/organizationStore';
import { dashboardApi, type ApiDashboard } from '../../../services/monitoringApi';

export type DashboardData = ApiDashboard;

export const dashboardService = {
  getDashboard: async (incidentLimit = 10): Promise<DashboardData> =>
    dashboardApi.get(requireOrganizationId(), incidentLimit),
};
