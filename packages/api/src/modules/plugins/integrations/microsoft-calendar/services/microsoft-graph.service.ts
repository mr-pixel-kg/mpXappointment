import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Client } from '@microsoft/microsoft-graph-client';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

import { PluginIdEnum } from '../../../constants/plugin.constants';
import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import type {
  MicrosoftCalendarEvent,
  MicrosoftCalendarInfo,
  MicrosoftEventData,
  MicrosoftEventResponse,
  MicrosoftShowAsStatus,
  OAuthStatusData,
} from '../types/microsoft-calendar.types';
import {
  MicrosoftAuthRevokedError,
  MicrosoftCalendarTruncatedError,
  MicrosoftThrottledError,
} from '../types/microsoft-calendar.types';
import { chunkDateRange } from '../utils/date-range-chunker';
import {
  getMicrosoftRetryAfterMs,
  isMicrosoftAuthError,
  isMicrosoftThrottledError,
  isMicrosoftTransientError,
} from '../utils/microsoft-api-error';
import { MsalService } from './msal.service';

interface MicrosoftCalendarRaw {
  id: string;
  name: string;
  isDefaultCalendar: boolean;
}

interface MicrosoftCalendarListResponse {
  value: MicrosoftCalendarRaw[];
}

interface MicrosoftEventRaw {
  id: string;
  webLink?: string;
  onlineMeeting?: { joinUrl?: string };
}

interface MicrosoftCalendarViewItem {
  showAs?: string;
  isAllDay?: boolean;
  isCancelled?: boolean;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
}

interface MicrosoftCalendarViewResponse {
  value?: MicrosoftCalendarViewItem[];
  '@odata.nextLink'?: string;
}

const CALENDAR_VIEW_PAGE_SIZE = 999;
const CALENDAR_VIEW_MAX_PAGES = 20;
const CALENDAR_VIEW_MAX_CHUNKS = 40;
const CALENDAR_VIEW_MAX_RETRIES = 3;
const CALENDAR_VIEW_RETRY_BASE_MS = 1000;
const CALENDAR_VIEW_MAX_RETRY_DELAY_MS = 30_000;
const CALENDAR_VIEW_RETRY_BUDGET_MS = 45_000;

@Injectable()
export class MicrosoftGraphService {
  private readonly logger = new Logger(MicrosoftGraphService.name);

  constructor(
    private readonly calendarPluginsService: CalendarPluginsService,
    private readonly pluginInternalDataService: PluginInternalDataService,
    private readonly msalService: MsalService,
  ) {}

  private async getClient(calendarId: string): Promise<Client> {
    const internalData = await this.pluginInternalDataService.getCalendarInternalData(
      calendarId,
      PluginIdEnum.MICROSOFT_CALENDAR,
    );
    const msalCache = internalData.msalCache as string | undefined;

    if (!msalCache) {
      throw new Error('No Microsoft account connected for this calendar');
    }

    const tokenResult = await this.msalService.acquireTokenSilent(msalCache);

    if (tokenResult.cache !== msalCache) {
      await this.pluginInternalDataService.updateCalendarInternalData(
        calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
        { msalCache: tokenResult.cache },
      );
    }

    return Client.init({
      authProvider: (done) => {
        done(null, tokenResult.accessToken);
      },
    });
  }

  async isConnected(calendarId: string): Promise<boolean> {
    try {
      const internalData = await this.pluginInternalDataService.getCalendarInternalData(
        calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
      );
      return !!internalData.msalCache;
    } catch (error) {
      if (error instanceof NotFoundException) {
        return false;
      }

      this.logger.error(
        `Could not determine Microsoft connection state for calendar ${calendarId}`,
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
        PluginIdEnum.MICROSOFT_CALENDAR,
      );

      if (!internalData.msalCache) {
        return { connected: false };
      }

      const pluginConfig = await this.calendarPluginsService.getPluginConfig(
        calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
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

  async listCalendars(calendarId: string): Promise<MicrosoftCalendarInfo[]> {
    const client = await this.getClient(calendarId);

    try {
      const response = (await client.api('/me/calendars').get()) as MicrosoftCalendarListResponse;

      return (response.value || []).map((cal) => ({
        id: cal.id,
        name: cal.name,
        isDefault: cal.isDefaultCalendar,
      }));
    } catch (error) {
      this.logger.error('Failed to list calendars from Microsoft Graph', error);
      this.rethrowMapped(error);
    }
  }

  private formatGraphDateTime(
    date: Date,
    timeZone: string,
  ): { dateTime: string; timeZone: string } {
    return {
      dateTime: formatInTimeZone(date, timeZone, "yyyy-MM-dd'T'HH:mm:ss"),
      timeZone,
    };
  }

  private buildGraphTimes(
    eventData: Pick<MicrosoftEventData, 'start' | 'end' | 'allDay'>,
    timeZone: string,
  ): {
    isAllDay: boolean;
    start: { dateTime: string; timeZone: string };
    end: { dateTime: string; timeZone: string };
  } {
    if (eventData.allDay) {
      return {
        isAllDay: true,
        start: { dateTime: `${eventData.allDay.startDate}T00:00:00`, timeZone },
        end: { dateTime: `${eventData.allDay.endDate}T00:00:00`, timeZone },
      };
    }

    return {
      isAllDay: false,
      start: this.formatGraphDateTime(eventData.start, timeZone),
      end: this.formatGraphDateTime(eventData.end, timeZone),
    };
  }

  async createEvent(
    calendarId: string,
    msCalendarId: string | undefined,
    eventData: MicrosoftEventData,
  ): Promise<MicrosoftEventResponse> {
    const client = await this.getClient(calendarId);

    const timeZone = eventData.timeZone || 'UTC';
    const times = this.buildGraphTimes(eventData, timeZone);

    const event = {
      transactionId: eventData.transactionId,
      subject: eventData.subject,
      body: eventData.body
        ? {
            contentType: eventData.isHtml ? 'HTML' : 'Text',
            content: eventData.body,
          }
        : undefined,
      isAllDay: times.isAllDay,
      start: times.start,
      end: times.end,
      location: eventData.location
        ? {
            displayName: eventData.location,
          }
        : undefined,
      showAs: eventData.showAs,
      isOnlineMeeting: eventData.isOnlineMeeting ?? false,
      onlineMeetingProvider: eventData.onlineMeetingProvider,
      isReminderOn: eventData.isReminderOn,
      reminderMinutesBeforeStart: eventData.reminderMinutesBeforeStart,
      attendees: eventData.attendees,
    };

    try {
      const endpoint = msCalendarId
        ? `/me/calendars/${msCalendarId}/events`
        : '/me/calendar/events';

      const response = (await client.api(endpoint).post(event)) as MicrosoftEventRaw;

      this.logger.debug(`Created MS Calendar event: ${response.id}`);

      return {
        id: response.id,
        webLink: response.webLink,
        onlineMeetingUrl: response.onlineMeeting?.joinUrl,
      };
    } catch (error) {
      this.logger.error('Failed to create event in Microsoft Calendar', error);
      this.rethrowMapped(error);
    }
  }

  async updateEvent(
    calendarId: string,
    eventId: string,
    eventData: Partial<MicrosoftEventData>,
  ): Promise<MicrosoftEventResponse> {
    const client = await this.getClient(calendarId);

    const timeZone = eventData.timeZone || 'UTC';

    const update: Record<string, unknown> = {};

    if (eventData.subject !== undefined) {
      update.subject = eventData.subject;
    }

    if (eventData.body !== undefined) {
      update.body = {
        contentType: eventData.isHtml ? 'HTML' : 'Text',
        content: eventData.body,
      };
    }

    if (eventData.start !== undefined && eventData.end !== undefined) {
      const times = this.buildGraphTimes(
        { start: eventData.start, end: eventData.end, allDay: eventData.allDay },
        timeZone,
      );
      update.isAllDay = times.isAllDay;
      update.start = times.start;
      update.end = times.end;
    }

    if (eventData.location !== undefined) {
      update.location = {
        displayName: eventData.location,
      };
    }

    if (eventData.showAs !== undefined) {
      update.showAs = eventData.showAs;
    }

    if (eventData.isOnlineMeeting !== undefined) {
      update.isOnlineMeeting = eventData.isOnlineMeeting;
    }

    if (eventData.onlineMeetingProvider !== undefined) {
      update.onlineMeetingProvider = eventData.onlineMeetingProvider;
    }

    if (eventData.isReminderOn !== undefined) {
      update.isReminderOn = eventData.isReminderOn;
    }

    if (eventData.reminderMinutesBeforeStart !== undefined) {
      update.reminderMinutesBeforeStart = eventData.reminderMinutesBeforeStart;
    }

    if (eventData.attendees !== undefined) {
      update.attendees = eventData.attendees;
    }

    try {
      const response = (await client
        .api(`/me/events/${eventId}`)
        .patch(update)) as MicrosoftEventRaw;

      this.logger.debug(`Updated MS Calendar event: ${eventId}`);

      return {
        id: response.id,
        webLink: response.webLink,
        onlineMeetingUrl: response.onlineMeeting?.joinUrl,
      };
    } catch (error) {
      this.logger.error(`Failed to update event ${eventId} in Microsoft Calendar`, error);
      this.rethrowMapped(error);
    }
  }

  async deleteEvent(calendarId: string, eventId: string): Promise<void> {
    const client = await this.getClient(calendarId);

    try {
      await client.api(`/me/events/${eventId}`).delete();
      this.logger.debug(`Deleted MS Calendar event: ${eventId}`);
    } catch (error) {
      this.logger.error(`Failed to delete event ${eventId} from Microsoft Calendar`, error);
      this.rethrowMapped(error);
    }
  }

  async getCalendarEvents(
    calendarId: string,
    msCalendarId: string | undefined,
    start: Date,
    end: Date,
  ): Promise<MicrosoftCalendarEvent[]> {
    const chunks = chunkDateRange(start, end);

    if (chunks.length === 0) return [];

    if (chunks.length > CALENDAR_VIEW_MAX_CHUNKS) {
      throw new Error(
        `Requested Microsoft Calendar range spans ${chunks.length} chunks, exceeding the limit of ${CALENDAR_VIEW_MAX_CHUNKS}`,
      );
    }

    const client = await this.getClient(calendarId);

    const basePath = msCalendarId
      ? `/me/calendars/${msCalendarId}/calendarView`
      : '/me/calendar/calendarView';

    const events: MicrosoftCalendarEvent[] = [];
    const deadline = Date.now() + CALENDAR_VIEW_RETRY_BUDGET_MS;

    for (const chunk of chunks) {
      const chunkEvents = await this.executeWithRetry(
        () => this.fetchCalendarViewChunk(client, basePath, chunk.start, chunk.end),
        deadline,
      );
      events.push(...chunkEvents);
    }

    const deduped = this.dedupeEvents(events);

    this.logger.debug(
      `Fetched ${deduped.length} events from MS Calendar ${msCalendarId ?? '(default)'} across ${chunks.length} chunk(s)`,
    );

    return deduped;
  }

  private async fetchCalendarViewChunk(
    client: Client,
    basePath: string,
    start: Date,
    end: Date,
  ): Promise<MicrosoftCalendarEvent[]> {
    const events: MicrosoftCalendarEvent[] = [];

    let nextLink: string | undefined;

    try {
      for (let page = 0; page < CALENDAR_VIEW_MAX_PAGES; page++) {
        const request = nextLink
          ? client.api(nextLink)
          : client
              .api(basePath)
              .query({
                startDateTime: start.toISOString(),
                endDateTime: end.toISOString(),
              })
              .select('start,end,showAs,isAllDay,isCancelled')
              .top(CALENDAR_VIEW_PAGE_SIZE);

        const response = (await request
          .header('Prefer', 'outlook.timezone="UTC"')
          .get()) as MicrosoftCalendarViewResponse;

        for (const item of response.value ?? []) {
          events.push({
            start: this.parseGraphDateTime(item.start),
            end: this.parseGraphDateTime(item.end),
            showAs: this.normalizeShowAs(item.showAs),
            isAllDay: item.isAllDay === true,
            isCancelled: item.isCancelled === true,
          });
        }

        nextLink = response['@odata.nextLink'];
        if (!nextLink) return events;
      }
    } catch (error) {
      this.logger.error('Failed to fetch events from Microsoft Calendar', error);
      this.rethrowMapped(error);
    }

    this.logger.error(
      `Reached calendarView page limit for ${start.toISOString()} to ${end.toISOString()}, refusing to return truncated availability`,
    );

    throw new MicrosoftCalendarTruncatedError(start, end, events.length);
  }

  private dedupeEvents(events: MicrosoftCalendarEvent[]): MicrosoftCalendarEvent[] {
    const seen = new Set<string>();

    return events.filter((event) => {
      const key = `${event.start.getTime()}|${event.end.getTime()}|${event.showAs}|${event.isAllDay}|${event.isCancelled}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private async executeWithRetry<T>(operation: () => Promise<T>, deadline: number): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= CALENDAR_VIEW_MAX_RETRIES; attempt++) {
      if (Date.now() >= deadline) {
        this.logger.warn('Microsoft Graph retry budget exhausted, aborting');
        throw new MicrosoftThrottledError(getMicrosoftRetryAfterMs(lastError));
      }

      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (!isMicrosoftTransientError(error) || attempt === CALENDAR_VIEW_MAX_RETRIES) {
          throw error;
        }

        const delayMs = this.resolveRetryDelayMs(error, attempt);

        if (Date.now() + delayMs >= deadline) {
          this.logger.warn('Microsoft Graph retry budget exhausted, aborting');
          throw new MicrosoftThrottledError(getMicrosoftRetryAfterMs(error));
        }

        this.logger.warn(
          `Microsoft Graph transient error, retrying in ${delayMs}ms (attempt ${attempt + 1}/${CALENDAR_VIEW_MAX_RETRIES})`,
        );

        await this.delay(delayMs);
      }
    }

    throw lastError;
  }

  private resolveRetryDelayMs(error: unknown, attempt: number): number {
    const retryAfterMs = getMicrosoftRetryAfterMs(error);

    if (retryAfterMs !== undefined) {
      return Math.min(retryAfterMs, CALENDAR_VIEW_MAX_RETRY_DELAY_MS);
    }

    const backoff = CALENDAR_VIEW_RETRY_BASE_MS * 2 ** attempt;
    const jitter = Math.floor(Math.random() * CALENDAR_VIEW_RETRY_BASE_MS);

    return Math.min(backoff + jitter, CALENDAR_VIEW_MAX_RETRY_DELAY_MS);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private rethrowMapped(error: unknown): never {
    if (isMicrosoftAuthError(error)) {
      throw new MicrosoftAuthRevokedError();
    }

    if (isMicrosoftThrottledError(error)) {
      throw new MicrosoftThrottledError(getMicrosoftRetryAfterMs(error));
    }

    throw error;
  }

  private parseGraphDateTime(value: { dateTime: string; timeZone?: string }): Date {
    const { dateTime, timeZone } = value;

    if (/(?:Z|[+-]\d{2}:?\d{2})$/.test(dateTime)) {
      return new Date(dateTime);
    }

    if (timeZone && timeZone !== 'UTC') {
      const zoned = fromZonedTime(dateTime, timeZone);
      if (!Number.isNaN(zoned.getTime())) {
        return zoned;
      }
      this.logger.warn(
        `Unrecognized Microsoft Graph time zone "${timeZone}", interpreting "${dateTime}" as UTC`,
      );
    }

    return new Date(`${dateTime}Z`);
  }

  private normalizeShowAs(showAs: string | undefined): MicrosoftShowAsStatus {
    switch (showAs) {
      case 'free':
      case 'tentative':
      case 'busy':
      case 'oof':
      case 'workingElsewhere':
        return showAs;
      default:
        return 'unknown';
    }
  }
}
