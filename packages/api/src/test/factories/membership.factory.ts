import { OrganizationRole } from '../../common/enums/organization-role.enum';
import type { Membership } from '../../modules/memberships/entities/membership.entity';
import { createMockOrganization } from './organization.factory';
import { createMockUser } from './user.factory';

let membershipIdCounter = 0;

export const resetMembershipFactory = () => {
  membershipIdCounter = 0;
};

export const createMockMembership = (overrides: Partial<Membership> = {}): Membership => {
  const id = overrides.id ?? `membership-${++membershipIdCounter}`;
  const now = new Date();

  return {
    id,
    user: overrides.user ?? createMockUser(),
    organization: overrides.organization ?? createMockOrganization(),
    role: overrides.role ?? OrganizationRole.MEMBER,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: 'deletedAt' in overrides ? overrides.deletedAt : undefined,
  } as Membership;
};

export const createOwnerMembership = (overrides: Partial<Membership> = {}): Membership => {
  return createMockMembership({
    role: OrganizationRole.OWNER,
    ...overrides,
  });
};

export const createAdminMembership = (overrides: Partial<Membership> = {}): Membership => {
  return createMockMembership({
    role: OrganizationRole.ADMIN,
    ...overrides,
  });
};
