import apiClient from "./client.ts";

export interface TimeSegment {
  id: string;
  calendarId: string;
  organizationId: string;
  startDateTime: string;
  endDateTime: string;
  recurrence?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTimeSegmentPayload {
  startDateTime: string;
  endDateTime: string;
  recurrence?: string;
}

export interface UpdateTimeSegmentPayload {
  startDateTime?: string;
  endDateTime?: string;
  recurrence?: string;
}

/**
 * Create a new time segment in a calendar
 */
export async function createTimeSegment(
  orgId: string,
  calendarId: string,
  payload: CreateTimeSegmentPayload,
): Promise<TimeSegment> {
  const response = await apiClient.post<TimeSegment>(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments`,
    payload,
  );
  return response.data;
}

/**
 * Get all time segments for a calendar
 */
export async function fetchTimeSegments(
  orgId: string,
  calendarId: string,
): Promise<TimeSegment[]> {
  const response = await apiClient.get<TimeSegment[]>(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments`,
  );
  return response.data;
}

/**
 * Get a specific time segment by ID
 */
export async function fetchTimeSegmentById(
  orgId: string,
  calendarId: string,
  timeSegmentId: string,
): Promise<TimeSegment> {
  const response = await apiClient.get<TimeSegment>(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments/${timeSegmentId}`,
  );
  return response.data;
}

/**
 * Update a specific time segment
 */
export async function updateTimeSegment(
  orgId: string,
  calendarId: string,
  timeSegmentId: string,
  payload: UpdateTimeSegmentPayload,
): Promise<TimeSegment> {
  const response = await apiClient.put<TimeSegment>(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments/${timeSegmentId}`,
    payload,
  );
  return response.data;
}

export async function replaceAllTimeSegments(
  orgId: string,
  calendarId: string,
  segments: CreateTimeSegmentPayload[],
): Promise<TimeSegment[]> {
  const response = await apiClient.put<TimeSegment[]>(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments/bulk`,
    segments,
  );
  return response.data;
}

/**
 * delete a specific time segment
 */
export async function removeTimeSegment(
  orgId: string,
  calendarId: string,
  timeSegmentId: string,
): Promise<void> {
  await apiClient.delete(
    `/organizations/${orgId}/calendars/${calendarId}/time-segments/${timeSegmentId}`,
  );
}
