import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { InvitationStatus } from '../../modules/invitations/enums/invitation-status.enum';
import type { OrganizationInvitation } from '../../modules/invitations/entities/organization-invitation.entity';
import { createMockOrganization } from './organization.factory';
import { createMockUser } from './user.factory';

let invitationIdCounter = 0;

export const resetInvitationFactory = () => {
  invitationIdCounter = 0;
};

export const createMockInvitation = (
  overrides: Partial<OrganizationInvitation> = {},
): OrganizationInvitation => {
  const id = overrides.id ?? `invitation-${++invitationIdCounter}`;
  const now = new Date();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  return {
    id,
    organization: overrides.organization ?? createMockOrganization(),
    email: overrides.email ?? `invited${invitationIdCounter}@example.com`,
    role: overrides.role ?? OrganizationRole.MEMBER,
    token: overrides.token ?? `token-${id}-${'a'.repeat(48)}`,
    code: overrides.code ?? `ABCD-${String(invitationIdCounter).padStart(4, '0')}`,
    status: overrides.status ?? InvitationStatus.PENDING,
    expiresAt: overrides.expiresAt ?? expiresAt,
    invitedBy: overrides.invitedBy ?? createMockUser(),
    acceptedBy: 'acceptedBy' in overrides ? overrides.acceptedBy : undefined,
    acceptedAt: 'acceptedAt' in overrides ? overrides.acceptedAt : undefined,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: 'deletedAt' in overrides ? overrides.deletedAt : undefined,
  } as OrganizationInvitation;
};

export const createExpiredInvitation = (
  overrides: Partial<OrganizationInvitation> = {},
): OrganizationInvitation => {
  const pastExpiry = new Date();
  pastExpiry.setDate(pastExpiry.getDate() - 1);

  return createMockInvitation({
    expiresAt: pastExpiry,
    ...overrides,
  });
};
