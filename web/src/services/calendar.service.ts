import apiClient from "./client.ts";

import {
  Contributor,
  ContributorRole,
} from "@/services/contributor.service.ts";
import { Form } from "@/services/forms.service.ts";

export interface Calendar {
  id: string;
  name: string;
  slug: string;
  durations: number[];
  form?: Form | null;
  description: string;
  createdAt: string;
  updatedAt: string;
  icon: CalendarIcon;
  allowedSlotSizes?: number[];
  contributors: Contributor[];
  isPublic: boolean;
  isActive: boolean;
  tags?: string[];
  confirmationRequired?: boolean;
  createdBy?: Contributor;
}

export interface CalendarIcon {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: Date;
  updatedAt: string;
  url: string;
}
export interface CreateCalendarPayload {
  name: string;
  tags?: string[];
  slug: string;
  allowedSlotSizes?: number[];
}

export interface AvailableSlot {
  start: string;
  end: string;
}

export interface UpdateCalendarPayload {
  name?: string;
  tags?: string[];
  allowedSlotSizes?: number[];
}

export interface PaginatedCalendars {
  data: Calendar[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

const CalendarService = {
  async create(
    organizationId: string,
    payload: CreateCalendarPayload,
  ): Promise<Calendar> {
    try {
      const response = await apiClient.post<Calendar>(
        `/organizations/${organizationId}/calendars`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async list(
    organizationId: string,
    params?: Record<string, any>,
  ): Promise<PaginatedCalendars> {
    try {
      const response = await apiClient.get<PaginatedCalendars>(
        `/organizations/${organizationId}/calendars`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getById(organizationId: string, calendarId: string): Promise<Calendar> {
    try {
      const response = await apiClient.get<Calendar>(
        `/organizations/${organizationId}/calendars/${calendarId}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async update(
    organizationId: string,
    calendarId: string,
    payload: UpdateCalendarPayload,
  ): Promise<Calendar> {
    try {
      const response = await apiClient.patch<Calendar>(
        `/organizations/${organizationId}/calendars/${calendarId}`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async remove(organizationId: string, calendarId: string): Promise<void> {
    try {
      await apiClient.delete(
        `/organizations/${organizationId}/calendars/${calendarId}`,
      );
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getAvailableSlots(
    organizationId: string,
    calendarId: string,
    from: string,
    to: string,
    slotSize?: number,
  ): Promise<AvailableSlot[]> {
    try {
      const params: Record<string, any> = { from, to };
      if (slotSize !== undefined) {
        params.slotSize = slotSize;
      }
      const response = await apiClient.get(
        `/organizations/${organizationId}/calendars/${calendarId}/available-slots`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
  async addContributor(
    organizationId: string,
    calendarId: string,
    membershipId: string,
    role: ContributorRole,
  ): Promise<Contributor> {
    try {
      const response = await apiClient.post<Contributor>(
        `/organizations/${organizationId}/calendars/${calendarId}/contributors`,
        { role, membershipId },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateContributorRole(
    organizationId: string,
    calendarId: string,
    membershipId: string,
    role: ContributorRole,
  ): Promise<Contributor> {
    try {
      const response = await apiClient.patch<Contributor>(
        `/organizations/${organizationId}/calendars/${calendarId}/contributors/${membershipId}`,
        { role },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async removeContributor(
    organizationId: string,
    calendarId: string,
    membershipId: string,
  ): Promise<void> {
    try {
      await apiClient.delete(
        `/organizations/${organizationId}/calendars/${calendarId}/contributors/${membershipId}`,
      );
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getOrganizationCalendarTags(orgId: string): Promise<string[]> {
    try {
      const response = await apiClient.get<string[]>(
        `/organizations/${orgId}/calendars/tags`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async assignForm(
    organizationId: string,
    calendarId: string,
    formId?: string,
  ): Promise<Calendar> {
    try {
      const response = await apiClient.patch<Calendar>(
        `/organizations/${organizationId}/calendars/${calendarId}/form`,
        { formId },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async unassignForm(
    organizationId: string,
    calendarId: string,
  ): Promise<Calendar> {
    try {
      const response = await apiClient.patch<Calendar>(
        `/organizations/${organizationId}/calendars/${calendarId}/form`,
        { formId: null },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async uploadCalendarIcon(
    organizationId: string,
    calendarId: string,
    file: File | Blob,
  ): Promise<Calendar> {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await apiClient.put<Calendar>(
        `/organizations/${organizationId}/calendars/${calendarId}/icon`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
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

export default CalendarService;
