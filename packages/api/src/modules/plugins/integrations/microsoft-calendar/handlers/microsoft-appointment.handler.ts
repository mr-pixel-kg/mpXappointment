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
import { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type {
  MicrosoftCalendarPluginConfig,
  MicrosoftEventAttendee,
} from '../types/microsoft-calendar.types';
import {
  generateAppointmentHtmlBody,
  generateAppointmentSubject,
} from '../utils/event-body-generator';

@Injectable()
@PluginEventHandler({
  pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
  events: [
    PluginEventType.APPOINTMENT_CREATED,
    PluginEventType.APPOINTMENT_CONFIRMED,
    PluginEventType.APPOINTMENT_CANCELLED,
  ],
})
export class MicrosoftAppointmentHandler
  implements IPluginEventHandler<AppointmentEventData, MicrosoftCalendarPluginConfig>
{
  constructor(private readonly graphService: MicrosoftGraphService) {}

  async isCalendarSyncActive(ctx: PluginContext<MicrosoftCalendarPluginConfig>): Promise<boolean> {
    if (!ctx.calendarId || ctx.config.syncEnabled === false) {
      return false;
    }
    return this.graphService.isConnected(ctx.calendarId);
  }

  async resolveCalendarAccountEmail(
    ctx: PluginContext<MicrosoftCalendarPluginConfig>,
  ): Promise<string | null> {
    if (!ctx.calendarId) {
      return null;
    }
    const status = await this.graphService.getOAuthStatus(ctx.calendarId);
    return status.connected && status.email ? status.email : null;
  }

  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    ctx: PluginContext<MicrosoftCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { config, logger, calendarId } = ctx;

    if (!calendarId) {
      logger.warn('No calendar ID in event context, skipping MS Calendar sync');
      return { success: true };
    }

    if (config.syncEnabled === false) {
      logger.debug('MS Calendar sync is disabled for this calendar');
      return { success: true };
    }

    const isConnected = await this.graphService.isConnected(calendarId);
    if (!isConnected) {
      logger.debug('No Microsoft account connected for this calendar, skipping sync');
      return { success: true };
    }

    if (
      resolveGroupSyncRole(event.data) === GroupSyncRole.PARTICIPANT &&
      event.eventType !== PluginEventType.APPOINTMENT_CANCELLED
    ) {
      logger.debug('Group participant is covered by the host event, skipping MS Calendar sync');
      return { success: true };
    }

    logger.debug(
      `Handling ${event.eventType} for appointment in MS Calendar (calendar: ${calendarId})`,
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
      logger.error(`Failed to sync to MS Calendar: ${errorMessage}`, error);
      return { success: false, error: errorMessage };
    }
  }

  private async handleCreate(
    data: AppointmentEventData,
    calendarId: string,
    config: MicrosoftCalendarPluginConfig,
    ctx: PluginContext<MicrosoftCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { appointment, calendar } = data;
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const existingId = await ctx.data.get(appointment.id, 'externalId');
    if (typeof existingId === 'string' && existingId) {
      logger.debug(`MS Calendar event already exists for appointment: ${existingId}`);
      return { success: true, externalId: existingId };
    }

    const needsConfirmation = !!data.urls?.confirmationUrl;
    const htmlBody = generateAppointmentHtmlBody(
      data,
      { confirmed: !needsConfirmation },
      i18n,
      lang,
    );
    const subject = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
    const location = data.formSubmission?.extractedFields?.location;

    const msEvent = await this.graphService.createEvent(calendarId, config.calendarId, {
      transactionId: appointment.id,
      subject,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      body: htmlBody,
      isHtml: true,
      location: location ? String(location) : undefined,
      timeZone: calendar.timezone,
      showAs: needsConfirmation ? 'tentative' : 'busy',
      isOnlineMeeting: config.createTeamsMeeting ?? false,
      onlineMeetingProvider: config.createTeamsMeeting ? 'teamsForBusiness' : undefined,
      isReminderOn: config.reminderEnabled ?? true,
      reminderMinutesBeforeStart: this.resolveReminderMinutes(config),
      attendees: this.buildAttendees(data, config),
    });

    logger.debug(`Created MS Calendar event: ${msEvent.id}`);

    if (msEvent.onlineMeetingUrl) {
      await ctx.data.set(appointment.id, 'onlineMeetingUrl', msEvent.onlineMeetingUrl);
    }

    return {
      success: true,
      externalId: msEvent.id,
    };
  }

  private async handleConfirmation(
    data: AppointmentEventData,
    calendarId: string,
    config: MicrosoftCalendarPluginConfig,
    ctx: PluginContext<MicrosoftCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const externalId = await ctx.data.get(data.appointment.id, 'externalId');

    const confirmedBody = generateAppointmentHtmlBody(data, { confirmed: true }, i18n, lang);

    if (externalId && typeof externalId === 'string') {
      await this.graphService.updateEvent(calendarId, externalId, {
        showAs: 'busy',
        body: confirmedBody,
        isHtml: true,
      });

      logger.debug(`Updated MS Calendar event to busy: ${externalId}`);
      return { success: true };
    }

    logger.debug('No external event ID found for confirmation, creating new event');

    const { appointment, calendar } = data;
    const subject = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
    const location = data.formSubmission?.extractedFields?.location;

    const msEvent = await this.graphService.createEvent(calendarId, config.calendarId, {
      transactionId: appointment.id,
      subject,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      body: confirmedBody,
      isHtml: true,
      location: location ? String(location) : undefined,
      timeZone: calendar.timezone,
      showAs: 'busy',
      isOnlineMeeting: config.createTeamsMeeting ?? false,
      onlineMeetingProvider: config.createTeamsMeeting ? 'teamsForBusiness' : undefined,
      isReminderOn: config.reminderEnabled ?? true,
      reminderMinutesBeforeStart: this.resolveReminderMinutes(config),
      attendees: this.buildAttendees(data, config),
    });

    logger.debug(`Created MS Calendar event (on confirmation): ${msEvent.id}`);

    if (msEvent.onlineMeetingUrl) {
      await ctx.data.set(data.appointment.id, 'onlineMeetingUrl', msEvent.onlineMeetingUrl);
    }

    return {
      success: true,
      externalId: msEvent.id,
    };
  }

  private async handleCancellation(
    data: AppointmentEventData,
    calendarId: string,
    config: MicrosoftCalendarPluginConfig,
    ctx: PluginContext<MicrosoftCalendarPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { i18n, logger } = ctx;
    const lang = config.language ?? 'en';

    const externalId = await ctx.data.get(data.appointment.id, 'externalId');

    if (!externalId || typeof externalId !== 'string') {
      logger.debug('No external event ID found, skipping MS Calendar cancellation');
      return { success: true };
    }

    if (config.cancellationBehavior === 'cancel') {
      const originalSubject = generateAppointmentSubject(data, config.subjectTemplate, i18n, lang);
      const cancelledBody = generateAppointmentHtmlBody(data, { cancelled: true }, i18n, lang);

      await this.graphService.updateEvent(calendarId, externalId, {
        subject: `${config.cancellationPrefix ?? '[CANCELED]'} ${originalSubject}`,
        body: cancelledBody,
        isHtml: true,
        showAs: 'free',
        isReminderOn: false,
      });
      logger.debug(`Marked MS Calendar event as cancelled: ${externalId}`);
    } else {
      await this.graphService.deleteEvent(calendarId, externalId);
      await ctx.data.delete(data.appointment.id);
      logger.debug(`Deleted MS Calendar event: ${externalId}`);
    }

    return { success: true };
  }

  private resolveReminderMinutes(config: MicrosoftCalendarPluginConfig): number {
    return config.reminderMinutes ?? 15;
  }

  private buildAttendees(
    data: AppointmentEventData,
    config: MicrosoftCalendarPluginConfig,
  ): MicrosoftEventAttendee[] | undefined {
    const attendees: MicrosoftEventAttendee[] = groupParticipantEmails(data).map((address) => ({
      emailAddress: { address },
      type: 'required',
    }));

    const attendee = data.appointment.attendeeInfo;
    const email = attendee?.email?.trim();
    const alreadyInvited = attendees.some(
      (entry) => entry.emailAddress.address.toLowerCase() === email?.toLowerCase(),
    );
    if (shouldInviteCustomer(data, config.inviteAttendees) && email && !alreadyInvited) {
      const name = [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ').trim();
      attendees.push({
        emailAddress: { address: email, ...(name ? { name } : {}) },
        type: 'required',
      });
    }

    return attendees.length > 0 ? attendees : undefined;
  }
}
