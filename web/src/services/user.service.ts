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

export async function get2FASecret(): Promise<{ secret: string }> {
  const response = await apiClient.get("/users/2fa/setup/secret");
  return response.data;
}

export async function get2FAQRCode(): Promise<Blob> {
  const response = await apiClient.get("/users/2fa/setup/qrcode", {
    responseType: "blob",
  });
  return response.data;
}

export async function enable2FA(token: string): Promise<void> {
  await apiClient.post("/users/2fa/enable", { token });
}

export async function disable2FA(): Promise<void> {
  await apiClient.delete("/users/2fa/disable");
}

export async function getProfilePicture(userId: string): Promise<Blob> {
  const response = await apiClient.get(`/users/pfp/${userId}`, {
    responseType: "blob",
  });
  return response.data;
}
