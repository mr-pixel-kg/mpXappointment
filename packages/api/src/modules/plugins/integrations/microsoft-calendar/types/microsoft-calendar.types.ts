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

export interface MicrosoftEventAttendee {
  emailAddress: { address: string; name?: string };
  type: 'required' | 'optional' | 'resource';
}

export interface MicrosoftEventAllDay {
  startDate: string;
  endDate: string;
}

export interface MicrosoftEventData {
  transactionId?: string;
  subject: string;
  start: Date;
  end: Date;
  allDay?: MicrosoftEventAllDay;
  body?: string;
  isHtml?: boolean;
  location?: string;
  timeZone?: string;
  showAs?: 'free' | 'tentative' | 'busy' | 'oof' | 'workingElsewhere' | 'unknown';
  isOnlineMeeting?: boolean;
  onlineMeetingProvider?: string;
  isReminderOn?: boolean;
  reminderMinutesBeforeStart?: number;
  attendees?: MicrosoftEventAttendee[];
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

export type MicrosoftShowAsStatus =
  | 'free'
  | 'tentative'
  | 'busy'
  | 'oof'
  | 'workingElsewhere'
  | 'unknown';

export interface MicrosoftBusyFilterOptions {
  blockBusy?: boolean;
  blockTentative?: boolean;
  blockOutOfOffice?: boolean;
  blockWorkingElsewhere?: boolean;
  blockFree?: boolean;
  blockAllDayEvents?: boolean;
  blockCancelledEvents?: boolean;
  busyBufferMinutes?: number;
  freeAddsAvailability?: boolean;
  freeAvailabilityIncludesAllDay?: boolean;
}

export interface MicrosoftCalendarEvent {
  start: Date;
  end: Date;
  showAs: MicrosoftShowAsStatus;
  isAllDay: boolean;
  isCancelled: boolean;
}

export interface MicrosoftCalendarPluginConfig extends MicrosoftBusyFilterOptions {
  calendarId?: string;
  syncEnabled?: boolean;
  availabilityEnabled?: boolean;
  language?: string;
  cancellationBehavior?: 'delete' | 'cancel';
  cancellationPrefix?: string;
  subjectTemplate?: string;
  createTeamsMeeting?: boolean;
  inviteAttendees?: boolean;
  reminderEnabled?: boolean;
  reminderMinutes?: number;
}

export class MicrosoftAuthRevokedError extends Error {
  constructor() {
    super('Microsoft account connection expired or was revoked');
    this.name = 'MicrosoftAuthRevokedError';
  }
}

export class MicrosoftThrottledError extends Error {
  constructor(readonly retryAfterMs?: number) {
    super('Microsoft Graph throttled the request');
    this.name = 'MicrosoftThrottledError';
  }
}

export class MicrosoftCalendarTruncatedError extends Error {
  constructor(
    readonly chunkStart: Date,
    readonly chunkEnd: Date,
    readonly eventsFetched: number,
  ) {
    super(
      `Microsoft Graph returned more events than can be read for ${chunkStart.toISOString()} to ${chunkEnd.toISOString()} (${eventsFetched} fetched)`,
    );
    this.name = 'MicrosoftCalendarTruncatedError';
  }
}
