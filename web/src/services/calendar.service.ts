import apiClient from "./client.ts";

import { Organization } from "@/services/organization.service.ts";
import { User } from "@/services/user.service.ts";

export type OwnershipFilter = "all" | "mine" | "shared";
export type ActiveFilter = "all" | "active" | "inactive";
export type VisibilityFilter = "all" | "public" | "private";

export interface Calendar {
  id: string;
  pfp: CalendarPfp;
  name: string;
  description: string;
  isPublic: boolean;
  bufferTime: number;
  createdAt: string;
  updatedAt: string;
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
 * Generate discrete time slots for a calendar
 */
export async function getDiscreteSlots(
  orgId: string,
  calendarId: string,
  start: Date,
  end: Date,
  slotDuration: number,
): Promise<DiscreteSlot[]> {
  const params = new URLSearchParams({
    start: start.toISOString(),
    end: end.toISOString(),
    slotDuration: slotDuration.toString(),
  });

  const response = await apiClient.get<DiscreteSlot[]>(
    `/organizations/${orgId}/calendars/${calendarId}/slots?${params.toString()}`,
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
