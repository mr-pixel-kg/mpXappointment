import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Membership } from '../../modules/memberships/entities/membership.entity';
import { Organization } from '../../modules/organizations/entities/organization.entity';
import { OrganizationRequest } from '../interfaces/organization-request.interface';

export interface ActiveOrganizationData {
  organization: Organization;
  membership: Membership;
}

type ActiveOrganizationField = 'organization' | 'membership';

export const ActiveOrganization = createParamDecorator(
  (
    field: ActiveOrganizationField | undefined,
    ctx: ExecutionContext,
  ): Organization | Membership | ActiveOrganizationData | undefined => {
    const request = ctx.switchToHttp().getRequest<OrganizationRequest>();

    if (field === 'organization') {
      return request.organization;
    }

    if (field === 'membership') {
      return request.membership;
    }

    return {
      organization: request.organization!,
      membership: request.membership!,
    };
  },
);
