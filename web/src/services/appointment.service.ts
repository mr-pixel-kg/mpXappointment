import apiClient from "./client.ts";

export interface Attendee {
  name: string;
  email: string;
}

export interface Appointment {
  id: string;
  calendarId?: string;
  start: string;
  end: string;
  description?: string;
  title?: string;
  status: string;
  attendees?: Attendee[];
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
  description?: string;
  status?: string;
  attendees?: Attendee[];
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
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default AppointmentService;
