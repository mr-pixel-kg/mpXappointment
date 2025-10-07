import apiClient from "./client.ts";

import { User } from "@/services/user.service.ts";

export enum MembershipRole {
  OWNER = "owner",
  ADMIN = "admin",
  MEMBER = "member",
}

export interface Membership {
  id: string;
  userId?: string;
  organizationId: string;
  user: User | null;
  email?: string;
  role: MembershipRole;
  status: "active" | "pending" | "rejected";
  invitedAt?: string;
  inviteToken?: InviteToken;
  acceptedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InviteToken {
  id: string;
  email: string;
  token: string;
  createdAt: string;
}

export interface InviteMemberPayload {
  email: string;
  role: MembershipRole;
}

export interface UpdateMemberRolePayload {
  role: MembershipRole;
}

export interface TransferOwnershipPayload {
  email: string;
}

export interface PaginatedMemberships {
  data: Membership[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

const MembershipService = {
  async validateInviteIdentifier(identifier: string): Promise<{
    valid: boolean;
    organizationId?: string;
    organizationName?: string;
    membershipId?: string;
    role?: string;
    error?: string;
  }> {
    try {
      const response = await apiClient.get(`/invite/details`, {
        params: { identifier },
      });
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async invite(
    organizationId: string,
    payload: InviteMemberPayload,
  ): Promise<Membership> {
    try {
      const response = await apiClient.post<Membership>(
        `/organizations/${organizationId}/memberships/invite`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async accept(
    organizationId: string,
    identifier: string,
  ): Promise<Membership> {
    try {
      const response = await apiClient.post<Membership>(
        `/organizations/${organizationId}/memberships/accept`,
        {},
        { params: { identifier } },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async reject(
    organizationId: string,
    identifier?: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/organizations/${organizationId}/memberships/reject`,
        {},
        { params: identifier ? { identifier } : {} },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async list(
    organizationId: string,
    params: Record<string, any> = {},
  ): Promise<PaginatedMemberships> {
    try {
      const response = await apiClient.get<PaginatedMemberships>(
        `/organizations/${organizationId}/memberships`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateRole(
    organizationId: string,
    userId: string,
    payload: UpdateMemberRolePayload,
  ): Promise<Membership> {
    try {
      const response = await apiClient.patch<Membership>(
        `/organizations/${organizationId}/memberships/${userId}/role`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async remove(organizationId: string, membershipId: string): Promise<void> {
    try {
      await apiClient.delete(
        `/organizations/${organizationId}/memberships/${membershipId}`,
      );
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async transferOwnership(
    organizationId: string,
    payload: TransferOwnershipPayload,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/organizations/${organizationId}/memberships/transfer-ownership`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async leave(organizationId: string): Promise<void> {
    try {
      await apiClient.post(
        `/organizations/${organizationId}/memberships/leave`,
      );
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default MembershipService;
