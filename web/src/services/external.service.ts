import apiClient from "./client.ts";

import { Organization } from "@/services/organization.service.ts";
import { CalendarIcon } from "@/services/calendar.service.ts";
import type { Form, FormSubmissionDto } from "@/services/forms.service.ts";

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

export interface ExternalCalendar {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  icon?: CalendarIcon;
  form?: Form;
}

export interface BookingRequestDto {
  formSubmission: FormSubmissionDto;
}

export interface BookingResponseDto {
  success: boolean;
  appointmentId?: string;
  formSubmissionId?: string;
  confirmationRequired?: boolean;
  errors?: string[];
  data?: any;
  message?: string;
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

  async getCalendarBySlug(
    organizationSlug: string,
    calendarSlug: string,
  ): Promise<ExternalCalendar> {
    try {
      const response = await apiClient.get<ExternalCalendar>(
        `/external/calendar/${organizationSlug}/${calendarSlug}`,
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
    organizationSlug: string,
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
        `/external/calendar/${organizationSlug}/${calendarSlug}/slots?${params.toString()}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async createBooking(
    organizationSlug: string,
    calendarSlug: string,
    bookingRequest: BookingRequestDto,
  ): Promise<BookingResponseDto> {
    try {
      const response = await apiClient.post<BookingResponseDto>(
        `/external/calendar/${organizationSlug}/${calendarSlug}/book`,
        bookingRequest,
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
