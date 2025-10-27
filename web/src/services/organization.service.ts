import apiClient from "./client.ts";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  profilePicture: Pfp;
  description?: string;
  createdAt: string;
  updatedAt: string;
  color: string;
  plan: string;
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
export interface CreateOrganizationPayload {
  name: string;
  slug: string;
  description?: string;
  color?: string;
}

export interface UpdateOrganizationPayload {
  name?: string;
  description?: string;
  color?: string;
}

export interface PaginatedOrganizations {
  data: Organization[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

const OrganizationService = {
  async create(payload: CreateOrganizationPayload): Promise<Organization> {
    try {
      const response = await apiClient.post<Organization>(
        "/organizations",
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async list(
    params: Record<string, any> = {},
  ): Promise<PaginatedOrganizations> {
    try {
      const response = await apiClient.get<PaginatedOrganizations>(
        "/organizations",
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getById(organizationId: string): Promise<Organization> {
    try {
      const response = await apiClient.get<Organization>(
        `/organizations/${organizationId}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async update(
    organizationId: string,
    payload: UpdateOrganizationPayload,
  ): Promise<Organization> {
    try {
      const response = await apiClient.patch<Organization>(
        `/organizations/${organizationId}`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async deactivate(organizationId: string): Promise<void> {
    try {
      await apiClient.delete(`/organizations/${organizationId}`);
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateProfilePicture(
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
  },
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default OrganizationService;
