import apiClient from "./client.ts";

export interface Member {
  id: string;
  isActive: boolean;
  pfp?: Pfp;
  firstName: string;
  lastName: string;
  email: string;
  role: "admin" | "member";
  joinedAt: Date;
}

export interface UpdateMemberPayload {
  role: "owner" | "admin" | "member";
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
