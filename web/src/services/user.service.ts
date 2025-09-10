import apiClient from "./client.ts";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  profilePicture: Pfp | null;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
}

export interface Pfp {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: Date;
  updatedAt: string;
  url: string;
}

const UserService = {
  async updateMe(payload: UpdateUserPayload): Promise<User> {
    try {
      const response = await apiClient.patch<User>("/users", payload);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateProfilePicture(file: File): Promise<User> {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await apiClient.put<User>("/users/pfp", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getProfilePicture(userId: string): Promise<Blob> {
    try {
      const response = await apiClient.get(`/users/pfp/${userId}`, {
        responseType: "blob",
      });
      return response.data;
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

export default UserService;
