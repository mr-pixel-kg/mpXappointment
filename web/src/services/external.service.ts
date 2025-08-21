import apiClient from "./client.ts";

import { Organization } from "@/services/organization.service.ts";
import { CalendarIcon } from "@/services/calendar.service.ts";
import { FormDefinition } from "@/services/forms.service.ts";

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
  icon?: CalendarIcon;
  formDefinition?: FormDefinition;
}

export interface FormSubmissionMetaDto {
  submittedAt?: string;
  clientId?: string;
  [key: string]: any;
}

export interface FormSubmissionDto {
  formId: string;
  values: Record<string, any>;
  meta?: FormSubmissionMetaDto;
}

export interface BookingRequestDto {
  formSubmission: FormSubmissionDto;
  appointmentStart: string;
  appointmentEnd: string;
}

export interface ValidationErrorDto {
  fieldId: string;
  message: string;
}

export interface BookingResponseDto {
  success: boolean;
  appointmentId?: string;
  formSubmissionId?: string;
  confirmationRequired?: boolean;
  errors?: string[];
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

  async getCalendarBySlug(calendarSlug: string): Promise<ExternalCalendar> {
    try {
      const response = await apiClient.get<ExternalCalendar>(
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

  async createBooking(
    calendarSlug: string,
    bookingRequest: BookingRequestDto,
  ): Promise<BookingResponseDto> {
    try {
      const response = await apiClient.post<BookingResponseDto>(
        `/external/calendar/${calendarSlug}/book`,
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
