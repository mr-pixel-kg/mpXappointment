export const DYNAMIC_OPTIONS_CALENDARS = 'calendars';

export interface OAuthInternalData {
  msalCache: string;
  homeAccountId: string | null;
}

export interface OAuthStatusData {
  email: string;
  connected: boolean;
  connectedAt?: string;
}

export interface MicrosoftEventData {
  subject: string;
  start: Date;
  end: Date;
  body?: string;
  isHtml?: boolean;
  location?: string;
  timeZone?: string;
  showAs?: 'free' | 'tentative' | 'busy' | 'oof' | 'workingElsewhere' | 'unknown';
  isOnlineMeeting?: boolean;
  onlineMeetingProvider?: string;
  isReminderOn?: boolean;
  reminderMinutesBeforeStart?: number;
}

export interface MicrosoftEventResponse {
  id: string;
  webLink?: string;
  onlineMeetingUrl?: string;
}

export interface MicrosoftCalendarInfo {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface MicrosoftCalendarPluginConfig {
  calendarId?: string;
  syncEnabled?: boolean;
  language?: string;
  cancellationBehavior?: 'delete' | 'cancel';
  cancellationPrefix?: string;
  subjectTemplate?: string;
  createTeamsMeeting?: boolean;
  reminderEnabled?: boolean;
  reminderMinutes?: number;
}
