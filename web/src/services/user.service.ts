import apiClient from "./client";

export interface User {
  id: string;
  pfp: Pfp | null;
  firstName: string;
  lastName: string;
  email: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
}

export interface Pfp {
  url: string;
  updatedAt: string;
}

export async function updateMe(payload: UpdateUserPayload): Promise<User> {
  const response = await apiClient.patch<User>("/users/me", payload);
  return response.data;
}

export async function updateProfilePicture(file: File): Promise<User> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.put<User>("/users/pfp", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
}

export async function getProfilePicture(userId: string): Promise<Blob> {
  const response = await apiClient.get(`/users/pfp/${userId}`, {
    responseType: "blob",
  });
  return response.data;
}
