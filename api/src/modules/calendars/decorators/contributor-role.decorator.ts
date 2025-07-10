import { SetMetadata } from '@nestjs/common';
import { ContributorRole } from '@/modules/calendars/entities/contributor.entity';

export const REQUIRE_CONTRIBUTOR_ROLE_KEY = 'require-contributor-role';

export const RequireContributorRole = (role: ContributorRole) =>
  SetMetadata(REQUIRE_CONTRIBUTOR_ROLE_KEY, role);
