import { apiRequest, ApiEnvelope } from '../../../services/apiClient';

export type OrganizationRole = 'owner' | 'admin' | 'editor' | 'viewer' | string;

export interface Organization {
  id: string;
  name: string;
  slug: string | null;
  role: OrganizationRole;
  created_at: string | null;
  updated_at: string | null;
}

export interface OrganizationMember {
  user_id: string;
  email: string;
  full_name: string;
  role: OrganizationRole;
  created_at: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  email: string;
  role: OrganizationRole;
  status: string;
  expires_at: string;
  created_at: string;
}

const base = (organizationId: string) => `/v1/organizations/${encodeURIComponent(organizationId)}`;

export const organizationsService = {
  async getOrganizations(): Promise<Organization[]> {
    const response = await apiRequest<ApiEnvelope<Organization[]>>('/v1/organizations');
    return response.data;
  },

  async getOrganization(organizationId: string): Promise<Organization> {
    const response = await apiRequest<ApiEnvelope<Organization>>(base(organizationId));
    return response.data;
  },

  async createOrganization(name: string): Promise<Organization> {
    const response = await apiRequest<ApiEnvelope<Organization>>('/v1/organizations', {
      method: 'POST',
      body: { name },
    });
    return response.data;
  },

  async renameOrganization(organizationId: string, name: string): Promise<Organization> {
    const response = await apiRequest<ApiEnvelope<Organization>>(base(organizationId), {
      method: 'PATCH',
      body: { name },
    });
    return response.data;
  },

  async getMembers(organizationId: string): Promise<OrganizationMember[]> {
    const response = await apiRequest<ApiEnvelope<OrganizationMember[]>>(`${base(organizationId)}/members`);
    return response.data;
  },

  async removeMember(organizationId: string, memberUserId: string): Promise<void> {
    await apiRequest(`${base(organizationId)}/members/${encodeURIComponent(memberUserId)}`, { method: 'DELETE' });
  },

  async leaveOrganization(organizationId: string): Promise<void> {
    await apiRequest(`${base(organizationId)}/members/me`, { method: 'DELETE' });
  },

  async getInvitations(organizationId: string): Promise<OrganizationInvitation[]> {
    const response = await apiRequest<ApiEnvelope<OrganizationInvitation[]>>(`${base(organizationId)}/invitations`);
    return response.data;
  },

  async inviteMember(organizationId: string, email: string, role: OrganizationRole): Promise<OrganizationInvitation> {
    const response = await apiRequest<ApiEnvelope<OrganizationInvitation>>(`${base(organizationId)}/invitations`, {
      method: 'POST',
      body: { email, role },
    });
    return response.data;
  },

  async cancelInvitation(organizationId: string, invitationId: string): Promise<void> {
    await apiRequest(`${base(organizationId)}/invitations/${encodeURIComponent(invitationId)}`, { method: 'DELETE' });
  },

  async transferOwnership(organizationId: string, userId: string): Promise<void> {
    await apiRequest(`${base(organizationId)}/transfer-ownership`, {
      method: 'POST',
      body: { user_id: userId },
    });
  },

  async acceptInvitation(token: string): Promise<{ organization_id: string; organization_name: string; role: string }> {
    const response = await apiRequest<ApiEnvelope<{ organization_id: string; organization_name: string; role: string }>>(
      '/v1/organizations/invitations/accept',
      { method: 'POST', body: { token } },
    );
    return response.data;
  },
};

export const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  editor: 'Editor',
  viewer: 'Viewer',
};

export const roleLabel = (role: string | null | undefined): string =>
  role ? ROLE_LABELS[role.toLowerCase()] ?? role.charAt(0).toUpperCase() + role.slice(1) : '';

export const canManageOrganization = (role: string | null | undefined) =>
  role === 'owner' || role === 'admin';

export const canEdit = (role: string | null | undefined) =>
  role === 'owner' || role === 'admin' || role === 'editor';
