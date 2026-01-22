import { Request } from 'express';

import { ActiveUserData } from '../../modules/auth/interfaces/active-user.interface';
import { Membership } from '../../modules/memberships/entities/membership.entity';
import { Organization } from '../../modules/organizations/entities/organization.entity';

export interface OrganizationRequest extends Request {
  user?: ActiveUserData;
  organization?: Organization;
  membership?: Membership;
}
