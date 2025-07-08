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
