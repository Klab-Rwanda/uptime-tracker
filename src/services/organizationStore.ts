import { UserFacingError } from './apiClient';

/**
 * Holds the organization the user is currently working in so that services
 * can scope their requests without every caller threading the id through.
 * OrganizationContext is the only writer.
 */
const STORAGE_KEY = 'uptime_selected_organization';

let activeOrganizationId: string | null =
  typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;

export const getActiveOrganizationId = (): string | null => activeOrganizationId;

export const setActiveOrganizationId = (organizationId: string | null) => {
  activeOrganizationId = organizationId;
  if (typeof localStorage === 'undefined') return;
  if (organizationId) localStorage.setItem(STORAGE_KEY, organizationId);
  else localStorage.removeItem(STORAGE_KEY);
};

export const requireOrganizationId = (): string => {
  if (!activeOrganizationId) {
    throw new UserFacingError('Select or create an organization to continue.');
  }
  return activeOrganizationId;
};
