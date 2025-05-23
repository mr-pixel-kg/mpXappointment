import apiClient from "./client.ts";

export interface Organization {
  id: string;
  name: string;
  website: string;
  pfp: OrgPfp;
  plan: string;
  color: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}
export interface OrgPfp {
  url: string;
  updatedAt: string;
}

export interface CreateOrganizationPayload {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateOrganizationPayload {
  name?: string;
  description?: string;
  color?: string;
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

export async function getOrganizationProfilePicture(
  orgId: string,
): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/organizations/pfp/${orgId}`, {
    responseType: "blob",
  });

  return response.data;
}

export async function updateOrganizationProfilePicture(
  orgId: string,
  file: File | Blob,
): Promise<Organization> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.put<Organization>(
    `/organizations/${orgId}/pfp`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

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
