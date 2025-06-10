import apiClient from "./client.ts";

import { User } from "@/services/user.service.ts";

export interface Member {
  id: string;
  isActive: boolean;
  user: User;
  role: "admin" | "member";
  joinedAt: Date;
}

export interface UpdateMemberPayload {
  role: "admin" | "member";
}

export interface Pfp {
  id: string;
  createdAt: Date;
  url: string;
}

export async function acceptInvitation(orgId: string): Promise<void> {
  await apiClient.post(`/organizations/${orgId}/members/accept`);
}

export async function inviteMember(
  orgId: string,
  inviteeEmail: string,
): Promise<Member> {
  const response = await apiClient.post<Member>(
    `/organizations/${orgId}/members`,
    { email: inviteeEmail },
  );
  return response.data;
}

export const fetchMembers = async (orgId: string): Promise<Member[]> => {
  const response = await apiClient.get(`/organizations/${orgId}/members`);
  return response.data;
};

export async function updateMember(
  orgId: string,
  userId: string,
  payload: UpdateMemberPayload,
): Promise<Member> {
  const response = await apiClient.patch<Member>(
    `/organizations/${orgId}/members/${userId}`,
    payload,
  );
  return response.data;
}

export async function removeMember(
  orgId: string,
  userId: string,
): Promise<void> {
  await apiClient.delete(`/organizations/${orgId}/members/${userId}`);
}
