export const DYNAMIC_OPTIONS_CALENDARS = 'calendars';

export interface GoogleOAuthInternalData {
  refreshToken: string;
  accessToken?: string | null;
  expiryDate?: number | null;
  accountEmail?: string;
}

export interface OAuthStatusData {
  email: string;
  connected: boolean;
  connectedAt?: string;
}

export type GoogleAttendeeResponseStatus = 'needsAction' | 'declined' | 'tentative' | 'accepted';

export interface GoogleEventAttendee {
  email: string;
  displayName?: string;
  responseStatus?: GoogleAttendeeResponseStatus;
}

export interface GoogleEventAllDay {
  startDate: string;
  endDate: string;
}

export interface GoogleEventData {
  eventId?: string;
  summary: string;
  start: Date;
  end: Date;
  allDay?: GoogleEventAllDay;
  description?: string;
  location?: string;
  timeZone?: string;
  status?: 'confirmed' | 'tentative';
  transparency?: 'opaque' | 'transparent';
  createMeet?: boolean;
  meetRequestId?: string;
  reminderEnabled?: boolean;
  reminderMinutes?: number;
  attendees?: GoogleEventAttendee[];
  sendUpdates?: 'all' | 'none';
}

export interface GoogleEventResponse {
  id: string;
  htmlLink?: string;
  onlineMeetingUrl?: string;
}

export interface GoogleCalendarInfo {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface GoogleCalendarPluginConfig {
  calendarId?: string;
  syncEnabled?: boolean;
  language?: string;
  cancellationBehavior?: 'delete' | 'cancel';
  cancellationPrefix?: string;
  subjectTemplate?: string;
  createGoogleMeet?: boolean;
  inviteAttendees?: boolean;
  reminderEnabled?: boolean;
  reminderMinutes?: number;
}

export class GoogleAuthRevokedError extends Error {
  constructor() {
    super('Google account connection expired or was revoked');
    this.name = 'GoogleAuthRevokedError';
  }
}
