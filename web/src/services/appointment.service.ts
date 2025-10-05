import apiClient from "./client.ts";

import { StatusType } from "@/components/modules/calendar/details/appointments/appointments.types.ts";
import { FormSubmission } from "@/services/forms.service.ts";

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
  confirmationToken: string | null;
  confirmationExpiresAt: string | null;
  ip: string | null;
  deviceType: string | null;
  userAgent: string | null;
  source: string | null;
  cancellationReason: string | null;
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

  async getCancellationStatus(
    appointmentId: string,
    cancellationToken?: string,
  ): Promise<{
    appointment?: {
      id: string;
      title: string;
      start: string;
      end: string;
      status: string;
      calendar?: {
        name: string;
      };
    };
    alreadyCancelled: boolean;
    message?: string;
  }> {
    try {
      const response = await apiClient.get(
        `/appointments/cancel/${appointmentId}`,
        {
          params: cancellationToken ? { token: cancellationToken } : undefined,
        },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async cancelAppointment(
    appointmentId: string,
    cancellationToken?: string,
    cancellationReason?: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/appointments/cancel/${appointmentId}`,
        { cancellationToken, cancellationReason },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
};

export function extractAttendeesFromFormSubmission(
  appointment: Appointment,
): Attendee[] {
  if (!appointment.formSubmission?.data) {
    return [];
  }

  const contactInfo = appointment.formSubmission.data.find(
    (item: any) => item.email || item.firstName || item.lastName || item.phone,
  );

  if (!contactInfo) {
    return [];
  }

  return [
    {
      firstName: contactInfo.firstName || "",
      lastName: contactInfo.lastName || "",
      email: contactInfo.email || "",
      phone: contactInfo.phone || "",
    },
  ];
}

export function generateAppointmentTitle(appointment: Appointment): string {
  const attendees = extractAttendeesFromFormSubmission(appointment);
  if (attendees.length > 0 && attendees[0].firstName && attendees[0].lastName) {
    return `Appointment with ${attendees[0].firstName} ${attendees[0].lastName}`;
  }
  if (attendees.length > 0 && attendees[0].email) {
    return `Appointment with ${attendees[0].email}`;
  }
  return "Appointment";
}

export function generateAppointmentDescription(
  appointment: Appointment,
): string {
  const parts: string[] = [];

  if (appointment.formSubmission?.metadata?.source) {
    parts.push(`Source: ${appointment.formSubmission.metadata.source}`);
  }

  if (appointment.formSubmission?.metadata?.deviceType) {
    parts.push(`Device: ${appointment.formSubmission.metadata.deviceType}`);
  }

  const attendees = extractAttendeesFromFormSubmission(appointment);
  if (attendees.length > 0 && attendees[0].phone) {
    parts.push(`Phone: ${attendees[0].phone}`);
  }

  return parts.length > 0 ? parts.join(" • ") : "No description available";
}

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default AppointmentService;
