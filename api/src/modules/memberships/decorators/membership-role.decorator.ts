import { SetMetadata } from '@nestjs/common';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

export const REQUIRE_MEMBERSHIP_ROLE_KEY = 'requireMembershipRole';

export const RequiredMembershipRole = (role: MembershipRole) =>
  SetMetadata(REQUIRE_MEMBERSHIP_ROLE_KEY, role);
