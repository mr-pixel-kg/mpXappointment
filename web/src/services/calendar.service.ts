import apiClient from "./client.ts";

import { Organization } from "@/services/organization.service.ts";
import { User } from "@/services/user.service.ts";
import { Member } from "@/services/member.service.ts";

export interface Calendar {
  id: string;
  pfp: CalendarPfp;
  name: string;
  description: string;
  isPublic: boolean;
  bufferTime: number;
  createdAt: string;
  updatedAt: string;
  accessList: CalendarAccess[];
  tags: string[];
  isActive: boolean;

  organization: Organization;

  createdBy: {
    id: string;
    role: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    joinedAt: string;
    user: User;
  };
}

export interface CalendarPfp {
  id: string;
  mimeType: string;
  originalName: string;
  size: string;
  createdAt: string;
  url: string;
}

export interface CreateCalendarPayload {
  name: string;
  isPublic: boolean;
  tags: string[];
  description?: string;
}

export interface UpdateCalendarPayload {
  name?: string;
  isPublic: boolean;
  tags: string[];
  description?: string;
}

export interface DiscreteSlot {
  start: string;
  end: string;
}

export type CalendarAccessLevel = "read" | "write";

export interface CalendarAccess {
  id: string;
  accessLevel: CalendarAccessLevel;
  createdAt: string;
  member: Member;
}

/**
 * Grant calendar access to a user
 */
export async function grantCalendarAccess(
  orgId: string,
  calendarId: string,
  userId: string,
  accessLevel: CalendarAccessLevel,
): Promise<CalendarAccess> {
  const response = await apiClient.post<CalendarAccess>(
    `/organizations/${orgId}/calendars/${calendarId}/access/${userId}`,
    { accessLevel },
  );
  return response.data;
}

/**
 * Edit calendar access to a user
 */
export async function editCalendarAccess(
  orgId: string,
  calendarId: string,
  userId: string,
  accessLevel: CalendarAccessLevel,
): Promise<CalendarAccess> {
  const response = await apiClient.patch<CalendarAccess>(
    `/organizations/${orgId}/calendars/${calendarId}/access/${userId}`,
    { accessLevel },
  );
  return response.data;
}

/**
 * Revoke calendar access from a user
 */
export async function revokeCalendarAccess(
  orgId: string,
  calendarId: string,
  userId: string,
): Promise<void> {
  await apiClient.delete(
    `/organizations/${orgId}/calendars/${calendarId}/access/${userId}`,
  );
}

/**
 * Create a new calendar in org
 */
export async function createCalendar(
  orgId: string,
  payload: CreateCalendarPayload,
): Promise<Calendar> {
  const response = await apiClient.post<Calendar>(
    `/organizations/${orgId}/calendars`,
    payload,
  );
  return response.data;
}

/**
 * Get all calendars for an org
 */
export async function fetchCalendars(orgId: string): Promise<Calendar[]> {
  const response = await apiClient.get<Calendar[]>(
    `/organizations/${orgId}/calendars`,
  );
  return response.data;
}

/**
 * Get a calendar by ID in organization
 */
export async function fetchCalendarById(
  orgId: string,
  calendarId: string,
): Promise<Calendar> {
  const response = await apiClient.get<Calendar>(
    `/organizations/${orgId}/calendars/${calendarId}`,
  );
  return response.data;
}

/**
 * Update a calendar by ID in org
 */
export async function updateCalendar(
  orgId: string,
  calendarId: string,
  payload: UpdateCalendarPayload,
): Promise<Calendar> {
  const response = await apiClient.patch<Calendar>(
    `/organizations/${orgId}/calendars/${calendarId}`,
    payload,
  );
  return response.data;
}

/**
 * delete a calendar by ID for an organization
 */
export async function removeCalendar(
  orgId: string,
  calendarId: string,
): Promise<void> {
  await apiClient.delete(`/organizations/${orgId}/calendars/${calendarId}`);
}

export async function updateCalendarProfilePicture(
  orgId: string,
  calendarId: string,
  file: File | Blob,
): Promise<Organization> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.put<Organization>(
    `/organizations/${orgId}/calendars/${calendarId}/pfp`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
}
