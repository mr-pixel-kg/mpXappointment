import { Injectable } from '@nestjs/common';

import { resolveAppointmentAllDay } from '../../../../appointments/utils/all-day-interval';
import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginEventHandler } from '../../../infrastructure/decorators/event-handler.decorator';
import type {
  AppointmentEventData,
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import {
  GroupSyncRole,
  groupParticipantEmails,
  resolveGroupSyncRole,
  shouldInviteCustomer,
} from '../../../infrastructure/utils/appointment-group-sync';
import { GoogleCalendarService } from '../services/google-calendar.service';
import type {
  GoogleAttendeeResponseStatus,
  GoogleCalendarPluginConfig,
  GoogleEventAttendee,
} from '../types/google-calendar.types';
import { isGoogleNotFoundError } from '../utils/google-api-error';
import {
  generateAppointmentDescription,
  generateAppointmentSubject,
} from '../utils/event-content-generator';

@Injectable()
@PluginEventHandler({
  pluginId: PluginIdEnum.GOOGLE_CALENDAR,
  events: [
    PluginEventType.APPOINTMENT_CREATED,
    PluginEventType.APPOINTMENT_CONFIRMED,
    PluginEventType.APPOINTMENT_CANCELLED,
  ],
})
export class GoogleAppointmentHandler
  implements IPluginEventHandler<AppointmentEventData, GoogleCalendarPluginConfig>
{
  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  async isCalendarSyncActive(ctx: PluginContext<GoogleCalendarPluginConfig>): Promise<boolean> {
    if (!ctx.calendarId || ctx.config.syncEnabled === false) {
      return false;
    }
    return this.googleCalendarService.isConnected(ctx.calendarId);
  }

  async resolveCalendarAccountEmail(
    ctx: PluginContext<GoogleCalendarPluginConfig>,
  ): Promise<string | null> {
    if (!ctx.calendarId || !(await this.googleCalendarService.isConnected(ctx.calendarId))) {
      return null;
    }
    return this.googleCalendarService.getAccountEmail(ctx.calendarId);
  }

  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    ctx: PluginContext<GoogleCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { config, logger, calendarId } = ctx;

    if (!calendarId) {
      logger.warn('No calendar ID in event context, skipping Google Calendar sync');
      return { success: true };
    }

    if (config.syncEnabled === false) {
      logger.debug('Google Calendar sync is disabled for this calendar');
      return { success: true };
    }

    const isConnected = await this.googleCalendarService.isConnected(calendarId);
    if (!isConnected) {
      logger.debug('No Google account connected for this calendar, skipping sync');
      return { success: true };
    }

    if (
      resolveGroupSyncRole(event.data) === GroupSyncRole.PARTICIPANT &&
      event.eventType !== PluginEventType.APPOINTMENT_CANCELLED
    ) {
      logger.debug('Group participant is covered by the host event, skipping Google Calendar sync');
      return { success: true };
    }

    logger.debug(
      `Handling ${event.eventType} for appointment in Google Calendar (calendar: ${calendarId})`,
    );

    try {
      switch (event.eventType) {
        case PluginEventType.APPOINTMENT_CREATED:
          return await this.handleCreate(event.data, calendarId, config, ctx);

        case PluginEventType.APPOINTMENT_CONFIRMED:
          return await this.handleConfirmation(event.data, calendarId, config, ctx);

        case PluginEventType.APPOINTMENT_CANCELLED:
          return await this.handleCancellation(event.data, calendarId, config, ctx);

        default:
          return { success: true };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Failed to sync to Google Calendar: ${errorMessage}`, error);
      return { success: false, error: errorMessage };
    }
  }

  private async handleCreate(
    data: AppointmentEventData,
    calendarId: string,
    config: GoogleCalendarPluginConfig,
    ctx: PluginContext<GoogleCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { appointment, calendar } = data;
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const existingId = await ctx.data.get(appointment.id, 'externalId');
    if (typeof existingId === 'string' && existingId) {
      logger.debug(`Google Calendar event already exists for appointment: ${existingId}`);
      return { success: true, externalId: existingId };
    }

    const needsConfirmation = !!data.urls?.confirmationUrl;
    const description = generateAppointmentDescription(
      data,
      { confirmed: !needsConfirmation },
      i18n,
      lang,
    );
    const summary = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
    const location = data.formSubmission?.extractedFields?.location;
    const accountEmail = await this.googleCalendarService.getAccountEmail(calendarId);

    const googleEvent = await this.googleCalendarService.createEvent(
      calendarId,
      config.calendarId,
      {
        eventId: toGoogleEventId(appointment.id),
        summary,
        start: appointment.start,
        end: appointment.end,
        allDay: resolveAppointmentAllDay(appointment),
        description,
        location: location ? String(location) : undefined,
        timeZone: calendar.timezone,
        status: needsConfirmation ? 'tentative' : 'confirmed',
        transparency: 'opaque',
        createMeet: config.createGoogleMeet ?? false,
        meetRequestId: config.createGoogleMeet ? appointment.id : undefined,
        reminderEnabled: config.reminderEnabled ?? true,
        reminderMinutes: this.resolveReminderMinutes(config),
        attendees: this.buildAttendees(
          data,
          config,
          accountEmail,
          needsConfirmation ? 'tentative' : 'accepted',
        ),
        sendUpdates: this.resolveSendUpdates(data, config),
      },
    );

    logger.debug(`Created Google Calendar event: ${googleEvent.id}`);

    if (googleEvent.onlineMeetingUrl) {
      await ctx.data.set(appointment.id, 'onlineMeetingUrl', googleEvent.onlineMeetingUrl);
    }

    return {
      success: true,
      externalId: googleEvent.id,
    };
  }

  private async handleConfirmation(
    data: AppointmentEventData,
    calendarId: string,
    config: GoogleCalendarPluginConfig,
    ctx: PluginContext<GoogleCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const externalId = await ctx.data.get(data.appointment.id, 'externalId');

    const confirmedDescription = generateAppointmentDescription(
      data,
      { confirmed: true },
      i18n,
      lang,
    );
    const accountEmail = await this.googleCalendarService.getAccountEmail(calendarId);

    if (externalId && typeof externalId === 'string') {
      const attendees = await this.resolveConfirmedAttendees(
        calendarId,
        config,
        externalId,
        accountEmail,
      );

      await this.googleCalendarService.updateEvent(calendarId, config.calendarId, externalId, {
        status: 'confirmed',
        description: confirmedDescription,
        ...(attendees ? { attendees } : {}),
        sendUpdates: this.resolveSendUpdates(data, config),
      });

      logger.debug(`Updated Google Calendar event to confirmed: ${externalId}`);
      return { success: true };
    }

    logger.debug('No external event ID found for confirmation, creating new event');

    const { appointment, calendar } = data;
    const summary = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
    const location = data.formSubmission?.extractedFields?.location;

    const googleEvent = await this.googleCalendarService.createEvent(
      calendarId,
      config.calendarId,
      {
        eventId: toGoogleEventId(appointment.id),
        summary,
        start: appointment.start,
        end: appointment.end,
        allDay: resolveAppointmentAllDay(appointment),
        description: confirmedDescription,
        location: location ? String(location) : undefined,
        timeZone: calendar.timezone,
        status: 'confirmed',
        transparency: 'opaque',
        createMeet: config.createGoogleMeet ?? false,
        meetRequestId: config.createGoogleMeet ? appointment.id : undefined,
        reminderEnabled: config.reminderEnabled ?? true,
        reminderMinutes: this.resolveReminderMinutes(config),
        attendees: this.buildAttendees(data, config, accountEmail, 'accepted'),
        sendUpdates: this.resolveSendUpdates(data, config),
      },
    );

    logger.debug(`Created Google Calendar event (on confirmation): ${googleEvent.id}`);

    if (googleEvent.onlineMeetingUrl) {
      await ctx.data.set(data.appointment.id, 'onlineMeetingUrl', googleEvent.onlineMeetingUrl);
    }

    return {
      success: true,
      externalId: googleEvent.id,
    };
  }

  private async handleCancellation(
    data: AppointmentEventData,
    calendarId: string,
    config: GoogleCalendarPluginConfig,
    ctx: PluginContext<GoogleCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const externalId = await ctx.data.get(data.appointment.id, 'externalId');

    if (!externalId || typeof externalId !== 'string') {
      logger.debug('No external event ID found, skipping Google Calendar cancellation');
      return { success: true };
    }

    if (config.cancellationBehavior === 'cancel') {
      const originalSubject = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
      const cancelledDescription = generateAppointmentDescription(
        data,
        { cancelled: true },
        i18n,
        lang,
      );

      try {
        await this.googleCalendarService.updateEvent(calendarId, config.calendarId, externalId, {
          summary: `${config.cancellationPrefix ?? '[CANCELED]'} ${originalSubject}`,
          description: cancelledDescription,
          transparency: 'transparent',
          reminderEnabled: false,
          sendUpdates: this.resolveSendUpdates(data, config),
        });
        logger.debug(`Marked Google Calendar event as cancelled: ${externalId}`);
      } catch (error) {
        if (!isGoogleNotFoundError(error)) throw error;
        logger.debug(`Google Calendar event ${externalId} already deleted, nothing to cancel`);
        await ctx.data.delete(data.appointment.id);
      }
    } else {
      await this.googleCalendarService.deleteEvent(
        calendarId,
        config.calendarId,
        externalId,
        this.resolveSendUpdates(data, config),
      );
      await ctx.data.delete(data.appointment.id);
      logger.debug(`Deleted Google Calendar event: ${externalId}`);
    }

    return { success: true };
  }

  private resolveReminderMinutes(config: GoogleCalendarPluginConfig): number {
    return config.reminderMinutes ?? 15;
  }

  private resolveSendUpdates(
    data: AppointmentEventData,
    config: GoogleCalendarPluginConfig,
  ): 'all' | 'none' {
    if (groupParticipantEmails(data).length > 0) {
      return 'all';
    }
    return shouldInviteCustomer(data, config.inviteAttendees) ? 'all' : 'none';
  }

  private async resolveConfirmedAttendees(
    calendarId: string,
    config: GoogleCalendarPluginConfig,
    externalId: string,
    accountEmail: string | null,
  ): Promise<GoogleEventAttendee[] | undefined> {
    if (!accountEmail) return undefined;

    const attendees = await this.googleCalendarService.getEventAttendees(
      calendarId,
      config.calendarId,
      externalId,
    );

    const selfIndex = attendees.findIndex(
      (attendee) => attendee.email.toLowerCase() === accountEmail.toLowerCase(),
    );

    if (selfIndex >= 0) {
      attendees[selfIndex] = { ...attendees[selfIndex], responseStatus: 'accepted' };
      return attendees;
    }

    return [{ email: accountEmail, responseStatus: 'accepted' }, ...attendees];
  }

  private buildAttendees(
    data: AppointmentEventData,
    config: GoogleCalendarPluginConfig,
    accountEmail: string | null,
    selfResponseStatus: GoogleAttendeeResponseStatus,
  ): GoogleEventAttendee[] | undefined {
    const attendees: GoogleEventAttendee[] = [];

    if (accountEmail) {
      attendees.push({ email: accountEmail, responseStatus: selfResponseStatus });
    }

    const invited = new Set(attendees.map((entry) => entry.email.toLowerCase()));
    for (const email of groupParticipantEmails(data)) {
      if (!invited.has(email.toLowerCase())) {
        invited.add(email.toLowerCase());
        attendees.push({ email });
      }
    }

    if (shouldInviteCustomer(data, config.inviteAttendees)) {
      const attendee = data.appointment.attendeeInfo;
      const email = attendee?.email?.trim();
      if (email && !invited.has(email.toLowerCase())) {
        const name = [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ').trim();
        attendees.push({
          email,
          ...(name ? { displayName: name } : {}),
        });
      }
    }

    return attendees.length > 0 ? attendees : undefined;
  }
}

function toGoogleEventId(appointmentId: string): string {
  return appointmentId.replace(/-/g, '').toLowerCase();
}
