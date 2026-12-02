import type { AdminAction } from '../../../services/superAdminApi';

export const formatDateTime = (iso: string | null | undefined, empty = 'Never') =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : empty;

export const formatDate = (iso: string | null | undefined, empty = '—') =>
  iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : empty;

const sentence = (value: string) => value.replace(/[._]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** "organization.suspended" + details → "Organization suspended: Acme". */
export const describeAction = (action: AdminAction) => {
  const subject = ['name', 'organization_name', 'email', 'member_email', 'slug']
    .map((key) => action.details?.[key])
    .find((value): value is string => typeof value === 'string' && value !== '');
  return subject ? `${sentence(action.action)}: ${subject}` : sentence(action.action);
};

export const actionReason = (action: AdminAction) =>
  typeof action.details?.reason === 'string' && action.details.reason ? action.details.reason : null;
