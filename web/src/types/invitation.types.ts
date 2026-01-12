import type { OrganizationRole } from './organization.types';

export const InvitationStatus = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
} as const;

export type InvitationStatus = (typeof InvitationStatus)[keyof typeof InvitationStatus];

export interface InvitedByDto {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface AcceptedByDto {
  id: string;
  username: string;
  email: string;
}

export interface InvitationResponseDto {
  id: string;
  email: string;
  role: OrganizationRole;
  status: InvitationStatus;
  expiresAt: string;
  invitedBy: InvitedByDto;
  acceptedBy?: AcceptedByDto | null;
  acceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvitationDto {
  email: string;
  role?: OrganizationRole;
}
