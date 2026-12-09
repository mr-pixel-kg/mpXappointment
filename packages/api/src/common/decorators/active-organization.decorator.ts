import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Membership } from '../../modules/memberships/entities/membership.entity';
import { Organization } from '../../modules/organizations/entities/organization.entity';
import { OrganizationAccess } from '../../modules/rbac/effective-role';
import { OrganizationRequest } from '../interfaces/organization-request.interface';

export interface ActiveOrganizationData {
  organization: Organization;
  membership: Membership;
}

type ActiveOrganizationField = 'organization' | 'membership' | 'access';

export const ActiveOrganization = createParamDecorator(
  (
    field: ActiveOrganizationField | undefined,
    ctx: ExecutionContext,
  ): Organization | Membership | OrganizationAccess | ActiveOrganizationData | undefined => {
    const request = ctx.switchToHttp().getRequest<OrganizationRequest>();

    if (field === 'organization') {
      return request.organization;
    }

    if (field === 'membership') {
      return request.membership;
    }

    if (field === 'access') {
      return request.organizationAccess ?? { isGlobalAdmin: false, orgRole: null };
    }

    return {
      organization: request.organization!,
      membership: request.membership!,
    };
  },
);
