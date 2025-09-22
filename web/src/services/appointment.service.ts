import apiClient from "./client.ts";
import {StatusType} from "@/components/modules/calendar/details/appointments/appointments.types.ts";
import {FormSubmission} from "@/services/forms.service.ts";

export enum BookingSource {
  WEB = "web",
  MOBILE = "mobile",
  API = "api",
  OTHER = "other",
}

export interface BookingMetadata {
  ip?: string;
  deviceType?: string;
  userAgent?: string;
  source?: BookingSource;
  ulmCode?: string;
}

export interface Attendee {
  userId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  role?: string;
  organization?: string;
  notifyByEmail?: boolean;
}

export interface Appointment {
  id: string;
  start: string;
  end: string;
  status: StatusType;
  confirmationToken: string;
  confirmationExpiresAt: string;
  ip?: string;
  deviceType?: string;
  userAgent?: string;
  source?: BookingSource;
  cancellationReason?: string;
  formSubmission?: FormSubmission;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  extendedProps: {
    description: string;
    status: string;
    attendees: Attendee[];
  };
}

export interface CreateAppointmentPayload {
  start: string;
  end: string;
  attendees?: Attendee[];
  metadata?: BookingMetadata;
}

export interface PaginatedAppointments {
  data: Appointment[];
  meta?: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface AppointmentConfirmationStatus {
  appointment?: {
    id: string;
    title: string;
    start: string;
    end: string;
    description?: string;
    calendar?: {
      id: string;
      name: string;
    };
  };
  expired: boolean;
}

const AppointmentService = {
  async create(
    calendarId: string,
    payload: CreateAppointmentPayload,
  ): Promise<Appointment> {
    try {
      const response = await apiClient.post<Appointment>(
        `/appointments/${calendarId}`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async list(
    calendarId: string,
    params?: Record<string, any>,
  ): Promise<PaginatedAppointments> {
    try {
      const response = await apiClient.get<PaginatedAppointments>(
        `/appointments/${calendarId}`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getConfirmationStatus(
    token: string,
  ): Promise<AppointmentConfirmationStatus> {
    try {
      const response = await apiClient.get<AppointmentConfirmationStatus>(
        `/appointments/confirm/${token}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async confirmAppointment(token: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/appointments/confirm/${token}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async declineAppointment(token: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.delete<{ message: string }>(
        `/appointments/confirm/${token}`,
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

export default AppointmentService;
