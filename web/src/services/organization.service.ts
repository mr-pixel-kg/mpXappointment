import apiClient from "./client.ts";

export interface Organization {
  id: string;
  name: string;
  plan: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganizationPayload {
  name: string;
  description?: string;
}

export interface UpdateOrganizationPayload {
  name?: string;
  description?: string;
}

export async function createOrganization(
  payload: CreateOrganizationPayload,
): Promise<Organization> {
  const response = await apiClient.post<Organization>(
    "/organizations",
    payload,
  );
  return response.data;
}

export async function getUserOrganizations(): Promise<Organization[]> {
  const response = await apiClient.get<Organization[]>("/organizations");
  return response.data;
}

export async function getOrganization(orgId: string): Promise<Organization> {
  const response = await apiClient.get<Organization>(`/organizations/${orgId}`);
  return response.data;
}

export async function updateOrganization(
  orgId: string,
  payload: UpdateOrganizationPayload,
): Promise<Organization> {
  const response = await apiClient.patch<Organization>(
    `/organizations/${orgId}`,
    payload,
  );
  return response.data;
}

export async function deleteOrganization(orgId: string): Promise<void> {
  await apiClient.delete(`/organizations/${orgId}`);
}
