export type { Platform, PlatformFilters, PlatformListResponse, PlatformFormData, PlatformStatus } from './types/platform.types';
export { platformService } from './services/platformService';
export { platformDetailsService } from './services/platformDetailsService';
export { usePlatforms, useAllPlatforms } from './hooks/usePlatforms';
export { usePlatform } from './hooks/usePlatform';
export {
  PlatformTable,
  PlatformForm,
  PlatformFilter,
  StatusBadge,
  ClientSelect,
  AvailabilityMetrics,
  MonitoringHistory,
} from './components';
export { PlatformListPage, PlatformAddPage, PlatformEditPage, PlatformDetailsPage } from './pages';
export { platformRoutes } from './platformRouter';
