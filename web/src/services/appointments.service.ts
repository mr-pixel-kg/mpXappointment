import apiClient from "./client.ts";

export interface Appointment {
  id: string;
  calendarId: string;
  organizationId: string;
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentPayload {
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
}

export interface UpdateAppointmentPayload {
  title?: string;
  description?: string;
  startDateTime?: string;
  endDateTime?: string;
}

/**
 * Fetch all appointments for a calendar
 */
export async function fetchAppointments(
  orgId: string,
  calendarId: string,
): Promise<Appointment[]> {
  const response = await apiClient.get<Appointment[]>(
    `/organizations/${orgId}/calendars/${calendarId}/appointments`,
  );
  return response.data;
}

/**
 * Fetch one appointment by ID
 */
export async function fetchAppointmentById(
  orgId: string,
  calendarId: string,
  appointmentId: string,
): Promise<Appointment> {
  const response = await apiClient.get<Appointment>(
    `/organizations/${orgId}/calendars/${calendarId}/appointments/${appointmentId}`,
  );
  return response.data;
}

/**
 * Create a new appointment
 */
export async function createAppointment(
  orgId: string,
  calendarId: string,
  payload: CreateAppointmentPayload,
): Promise<Appointment> {
  const response = await apiClient.post<Appointment>(
    `/organizations/${orgId}/calendars/${calendarId}/appointments`,
    payload,
  );
  return response.data;
}

/**
 * Update an existing appointment
 */
export async function updateAppointment(
  orgId: string,
  calendarId: string,
  appointmentId: string,
  payload: UpdateAppointmentPayload,
): Promise<Appointment> {
  const response = await apiClient.put<Appointment>(
    `/organizations/${orgId}/calendars/${calendarId}/appointments/${appointmentId}`,
    payload,
  );
  return response.data;
}

/**
 * Delete an appointment by ID
 */
export async function deleteAppointment(
  orgId: string,
  calendarId: string,
  appointmentId: string,
): Promise<void> {
  await apiClient.delete(
    `/organizations/${orgId}/calendars/${calendarId}/appointments/${appointmentId}`,
  );
}
