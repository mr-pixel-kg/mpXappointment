import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { calendar, type calendar_v3 } from '@googleapis/calendar';

import type { BusySlot } from '../../../infrastructure/interfaces/data-provider.interface';
import { PluginIdEnum } from '../../../constants/plugin.constants';
import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import {
  GoogleAuthRevokedError,
  type GoogleCalendarInfo,
  type GoogleEventAttendee,
  type GoogleEventData,
  type GoogleEventResponse,
  type GoogleOAuthInternalData,
  type OAuthStatusData,
} from '../types/google-calendar.types';
import {
  isGoogleConflictError,
  isGoogleNotFoundError,
  isInvalidGrantError,
} from '../utils/google-api-error';
import { GoogleAuthService } from './google-auth.service';

const DEFAULT_CALENDAR_ID = 'primary';

const RETRY_CONFIG = {
  retry: 3,
  retryDelay: 100,
  statusCodesToRetry: [
    [429, 429],
    [500, 599],
  ],
  httpMethodsToRetry: ['GET', 'PUT', 'PATCH', 'DELETE'],
};

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);

  constructor(
    private readonly calendarPluginsService: CalendarPluginsService,
    private readonly pluginInternalDataService: PluginInternalDataService,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  private async getClient(calendarId: string): Promise<calendar_v3.Calendar> {
    const internalData = (await this.pluginInternalDataService.getCalendarInternalData(
      calendarId,
      PluginIdEnum.GOOGLE_CALENDAR,
    )) as Partial<GoogleOAuthInternalData>;

    if (!internalData.refreshToken) {
      throw new Error('No Google account connected for this calendar');
    }

    const auth = this.googleAuthService.createAuthorizedClient(
      internalData as GoogleOAuthInternalData,
      async (credentials) => {
        await this.pluginInternalDataService.updateCalendarInternalData(
          calendarId,
          PluginIdEnum.GOOGLE_CALENDAR,
          {
            accessToken: credentials.access_token ?? null,
            expiryDate: credentials.expiry_date ?? null,
            ...(credentials.refresh_token ? { refreshToken: credentials.refresh_token } : {}),
          },
        );
      },
    );

    return calendar({ version: 'v3', auth, retry: true, retryConfig: RETRY_CONFIG });
  }

  async isConnected(calendarId: string): Promise<boolean> {
    try {
      const internalData = await this.pluginInternalDataService.getCalendarInternalData(
        calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );
      return !!internalData.refreshToken;
    } catch (error) {
      if (error instanceof NotFoundException) {
        return false;
      }

      this.logger.error(
        `Could not determine Google connection state for calendar ${calendarId}`,
        error,
      );

      throw error;
    }
  }

  async getOAuthStatus(calendarId: string): Promise<{
    connected: boolean;
    email?: string;
    connectedAt?: string;
  }> {
    try {
      const internalData = await this.pluginInternalDataService.getCalendarInternalData(
        calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );

      if (!internalData.refreshToken) {
        return { connected: false };
      }

      const pluginConfig = await this.calendarPluginsService.getPluginConfig(
        calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );
      const oauthStatus = pluginConfig.config.oauthStatus as OAuthStatusData | undefined;

      return {
        connected: true,
        email: oauthStatus?.email,
        connectedAt: oauthStatus?.connectedAt,
      };
    } catch {
      return { connected: false };
    }
  }

  async getAccountEmail(calendarId: string): Promise<string | null> {
    try {
      const internalData = await this.pluginInternalDataService.getCalendarInternalData(
        calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );
      if (typeof internalData.accountEmail === 'string' && internalData.accountEmail) {
        return internalData.accountEmail;
      }

      const pluginConfig = await this.calendarPluginsService.getPluginConfig(
        calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );
      const oauthStatus = pluginConfig.config.oauthStatus as OAuthStatusData | undefined;
      return oauthStatus?.email || null;
    } catch {
      return null;
    }
  }

  async getEventAttendees(
    calendarId: string,
    googleCalendarId: string | undefined,
    eventId: string,
  ): Promise<GoogleEventAttendee[]> {
    const client = await this.getClient(calendarId);

    try {
      const response = await client.events.get({
        calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
        eventId,
      });

      return (response.data.attendees || [])
        .filter((attendee): attendee is calendar_v3.Schema$EventAttendee & { email: string } =>
          Boolean(attendee.email),
        )
        .map((attendee) => ({
          email: attendee.email,
          displayName: attendee.displayName ?? undefined,
          responseStatus: (attendee.responseStatus ??
            undefined) as GoogleEventAttendee['responseStatus'],
        }));
    } catch (error) {
      this.logger.error(
        `Failed to fetch attendees for event ${eventId} from Google Calendar`,
        error,
      );
      this.rethrowMapped(error);
    }
  }

  async listCalendars(calendarId: string): Promise<GoogleCalendarInfo[]> {
    const client = await this.getClient(calendarId);

    try {
      const response = await client.calendarList.list({ minAccessRole: 'writer' });

      return (response.data.items || [])
        .filter((item): item is calendar_v3.Schema$CalendarListEntry & { id: string } => !!item.id)
        .map((item) => ({
          id: item.id,
          name: item.summaryOverride || item.summary || item.id,
          isDefault: !!item.primary,
        }));
    } catch (error) {
      this.logger.error('Failed to list calendars from Google Calendar', error);
      this.rethrowMapped(error);
    }
  }

  private toEventDateTime(date: Date, timeZone: string): calendar_v3.Schema$EventDateTime {
    return {
      dateTime: date.toISOString(),
      timeZone,
    };
  }

  private buildEventTimes(
    eventData: Pick<GoogleEventData, 'start' | 'end' | 'allDay'>,
    timeZone: string,
  ): { start: calendar_v3.Schema$EventDateTime; end: calendar_v3.Schema$EventDateTime } {
    if (eventData.allDay) {
      return {
        start: { date: eventData.allDay.startDate },
        end: { date: eventData.allDay.endDate },
      };
    }

    return {
      start: this.toEventDateTime(eventData.start, timeZone),
      end: this.toEventDateTime(eventData.end, timeZone),
    };
  }

  private buildReminders(
    reminderEnabled: boolean | undefined,
    reminderMinutes: number | undefined,
  ): calendar_v3.Schema$Event['reminders'] {
    return {
      useDefault: false,
      overrides: reminderEnabled ? [{ method: 'popup', minutes: reminderMinutes ?? 15 }] : [],
    };
  }

  async createEvent(
    calendarId: string,
    googleCalendarId: string | undefined,
    eventData: GoogleEventData,
  ): Promise<GoogleEventResponse> {
    const client = await this.getClient(calendarId);

    const timeZone = eventData.timeZone || 'UTC';

    const times = this.buildEventTimes(eventData, timeZone);

    const requestBody: calendar_v3.Schema$Event = {
      id: eventData.eventId,
      summary: eventData.summary,
      description: eventData.description,
      start: times.start,
      end: times.end,
      location: eventData.location,
      status: eventData.status,
      transparency: eventData.transparency,
      reminders: this.buildReminders(eventData.reminderEnabled, eventData.reminderMinutes),
      attendees: eventData.attendees,
    };

    if (eventData.createMeet) {
      requestBody.conferenceData = {
        createRequest: {
          requestId: eventData.meetRequestId,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      };
    }

    try {
      const response = await client.events.insert({
        calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
        requestBody,
        conferenceDataVersion: eventData.createMeet ? 1 : 0,
        sendUpdates: eventData.sendUpdates ?? 'none',
      });

      this.logger.debug(`Created Google Calendar event: ${response.data.id}`);

      return this.toEventResponse(response.data);
    } catch (error) {
      if (eventData.eventId && isGoogleConflictError(error)) {
        const existing = await client.events.get({
          calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
          eventId: eventData.eventId,
        });
        if (existing.data.status !== 'cancelled') {
          this.logger.debug(
            `Google Calendar event ${eventData.eventId} already exists, reusing it`,
          );
          return this.toEventResponse(existing.data);
        }
        const restored = await client.events.update({
          calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
          eventId: eventData.eventId,
          requestBody: { ...requestBody, status: requestBody.status ?? 'confirmed' },
          conferenceDataVersion: eventData.createMeet ? 1 : 0,
          sendUpdates: eventData.sendUpdates ?? 'none',
        });
        this.logger.debug(`Restored cancelled Google Calendar event ${eventData.eventId}`);
        return this.toEventResponse(restored.data);
      }
      this.logger.error('Failed to create event in Google Calendar', error);
      this.rethrowMapped(error);
    }
  }

  async updateEvent(
    calendarId: string,
    googleCalendarId: string | undefined,
    eventId: string,
    eventData: Partial<GoogleEventData>,
  ): Promise<GoogleEventResponse> {
    const client = await this.getClient(calendarId);

    const timeZone = eventData.timeZone || 'UTC';

    const requestBody: calendar_v3.Schema$Event = {};

    if (eventData.summary !== undefined) {
      requestBody.summary = eventData.summary;
    }

    if (eventData.description !== undefined) {
      requestBody.description = eventData.description;
    }

    if (eventData.start !== undefined && eventData.end !== undefined) {
      const times = this.buildEventTimes(
        { start: eventData.start, end: eventData.end, allDay: eventData.allDay },
        timeZone,
      );
      requestBody.start = times.start;
      requestBody.end = times.end;
    }

    if (eventData.location !== undefined) {
      requestBody.location = eventData.location;
    }

    if (eventData.status !== undefined) {
      requestBody.status = eventData.status;
    }

    if (eventData.transparency !== undefined) {
      requestBody.transparency = eventData.transparency;
    }

    if (eventData.reminderEnabled !== undefined) {
      requestBody.reminders = this.buildReminders(
        eventData.reminderEnabled,
        eventData.reminderMinutes,
      );
    }

    if (eventData.attendees !== undefined) {
      requestBody.attendees = eventData.attendees;
    }

    try {
      const response = await client.events.patch({
        calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
        eventId,
        requestBody,
        sendUpdates: eventData.sendUpdates ?? 'none',
      });

      this.logger.debug(`Updated Google Calendar event: ${eventId}`);

      return this.toEventResponse(response.data);
    } catch (error) {
      this.logger.error(`Failed to update event ${eventId} in Google Calendar`, error);
      this.rethrowMapped(error);
    }
  }

  async deleteEvent(
    calendarId: string,
    googleCalendarId: string | undefined,
    eventId: string,
    sendUpdates: 'all' | 'none' = 'none',
  ): Promise<void> {
    const client = await this.getClient(calendarId);

    try {
      await client.events.delete({
        calendarId: googleCalendarId || DEFAULT_CALENDAR_ID,
        eventId,
        sendUpdates,
      });
      this.logger.debug(`Deleted Google Calendar event: ${eventId}`);
    } catch (error) {
      if (isGoogleNotFoundError(error)) {
        this.logger.debug(`Google Calendar event ${eventId} already deleted`);
        return;
      }
      this.logger.error(`Failed to delete event ${eventId} from Google Calendar`, error);
      this.rethrowMapped(error);
    }
  }

  async getBusySlots(
    calendarId: string,
    googleCalendarId: string | undefined,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const client = await this.getClient(calendarId);
    const targetCalendarId = googleCalendarId || DEFAULT_CALENDAR_ID;

    try {
      const response = await client.freebusy.query({
        requestBody: {
          timeMin: start.toISOString(),
          timeMax: end.toISOString(),
          items: [{ id: targetCalendarId }],
        },
      });

      const busyRanges = response.data.calendars?.[targetCalendarId]?.busy || [];

      const busySlots: BusySlot[] = [];
      for (const range of busyRanges) {
        if (!range.start || !range.end) continue;
        busySlots.push({
          start: new Date(range.start),
          end: new Date(range.end),
          source: PluginIdEnum.GOOGLE_CALENDAR,
        });
      }

      this.logger.debug(
        `Fetched ${busySlots.length} busy slots from Google Calendar ${targetCalendarId}`,
      );

      return busySlots;
    } catch (error) {
      this.logger.error('Failed to fetch busy slots from Google Calendar', error);
      this.rethrowMapped(error);
    }
  }

  private toEventResponse(event: calendar_v3.Schema$Event): GoogleEventResponse {
    const videoEntryPoint = event.conferenceData?.entryPoints?.find(
      (entryPoint) => entryPoint.entryPointType === 'video',
    );

    return {
      id: event.id ?? '',
      htmlLink: event.htmlLink ?? undefined,
      onlineMeetingUrl: event.hangoutLink ?? videoEntryPoint?.uri ?? undefined,
    };
  }

  private rethrowMapped(error: unknown): never {
    if (isInvalidGrantError(error)) {
      throw new GoogleAuthRevokedError();
    }
    throw error;
  }
}
