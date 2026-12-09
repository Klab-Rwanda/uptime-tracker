import { useOrganization } from '../../../contexts/OrganizationContext';
import { useApiData } from '../../../hooks/useApiData';
import { organizationsService } from '../../client/services/organizationsService';

export const useOrganizationOwnerEmail = () => {
  const { organizationId } = useOrganization();
  const { data: members } = useApiData(
    () => organizationsService.getMembers(organizationId!),
    [organizationId],
    { enabled: Boolean(organizationId), errorMessage: 'We could not load the organization owner email.' },
  );

  return members?.find((member) => member.role === 'owner')?.email ?? '';
};
