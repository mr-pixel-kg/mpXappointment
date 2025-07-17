import apiClient from "./client.ts";

import { Organization } from "@/services/organization.service.ts";
import { Calendar } from "@/services/calendar.service.ts";

export interface AvailableSlotsQuery {
  from: string;
  to: string;
  slotSize?: number;
}

export interface TimeSlot {
  start: string;
  end: string;
}


export interface IdToSlugResponse {
  calendarSlug: string;
  organizationSlug: string;
}


const ExternalService = {
  async getOrganizationBySlug(organizationSlug: string): Promise<Organization> {
    try {
      const response = await apiClient.get<Organization>(
        `/external/organization/${organizationSlug}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getCalendarBySlug(calendarSlug: string): Promise<Calendar> {
    try {
      const response = await apiClient.get<Calendar>(
        `/external/calendar/${calendarSlug}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getSlugsById(
    calendarId: string,
    organizationId: string,
  ): Promise<IdToSlugResponse> {
    try {
      const params = new URLSearchParams({
        calendarId,
        organizationId,
      });

      const response = await apiClient.get<IdToSlugResponse>(
        `/external/id-to-slug?${params.toString()}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getAvailableSlots(
    calendarSlug: string,
    query: AvailableSlotsQuery,
  ): Promise<TimeSlot[]> {
    try {
      const params = new URLSearchParams({
        from: query.from,
        to: query.to,
        ...(query.slotSize ? { slotSize: query.slotSize.toString() } : {}),
      });

      const response = await apiClient.get<TimeSlot[]>(
        `/external/calendar/${calendarSlug}/slots?${params.toString()}`,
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

export default ExternalService;
