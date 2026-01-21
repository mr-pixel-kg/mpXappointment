import { Injectable, Logger } from '@nestjs/common';

import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginEventHandler } from '../../../infrastructure/decorators/event-handler.decorator';
import type {
  AppointmentEventData,
  EventHandlerContext,
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type { MicrosoftCalendarPluginConfig } from '../types/microsoft-calendar.types';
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
export class MicrosoftAppointmentHandler implements IPluginEventHandler<AppointmentEventData> {
  private readonly logger = new Logger(MicrosoftAppointmentHandler.name);

  constructor(private readonly graphService: MicrosoftGraphService) {}

  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    context: EventHandlerContext,
  ): Promise<EventHandlerResult> {
    const config = context.config as MicrosoftCalendarPluginConfig;
    const calendarId = context.calendarId;

    if (!calendarId) {
      this.logger.warn('No calendar ID in event context, skipping MS Calendar sync');
      return { success: true };
    }

    if (config.syncEnabled === false) {
      this.logger.debug('MS Calendar sync is disabled for this calendar');
      return { success: true };
    }

    const isConnected = await this.graphService.isConnected(calendarId);
    if (!isConnected) {
      this.logger.debug('No Microsoft account connected for this calendar, skipping sync');
      return { success: true };
    }

    this.logger.debug(
      `Handling ${event.eventType} for appointment in MS Calendar (calendar: ${calendarId})`,
    );

    try {
      switch (event.eventType) {
        case PluginEventType.APPOINTMENT_CREATED:
        case PluginEventType.APPOINTMENT_CONFIRMED:
          return await this.handleCreateOrUpdate(event.data, calendarId, config);

        case PluginEventType.APPOINTMENT_CANCELLED:
          return this.handleCancellation(event.data, calendarId);

        default:
          return { success: true };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to sync to MS Calendar: ${errorMessage}`, error);
      return { success: false, error: errorMessage };
    }
  }

  private async handleCreateOrUpdate(
    data: AppointmentEventData,
    calendarId: string,
    config: MicrosoftCalendarPluginConfig,
  ): Promise<EventHandlerResult> {
    const { appointment, calendar } = data;

    const htmlBody = generateAppointmentHtmlBody(data);
    const subject = generateAppointmentSubject(data);
    const location = data.formSubmission?.extractedFields?.location;

    const msEvent = await this.graphService.createEvent(calendarId, config.calendarId, {
      subject,
      start: appointment.start,
      end: appointment.end,
      body: htmlBody,
      isHtml: true,
      location: location ? String(location) : undefined,
      timeZone: calendar.timezone,
    });

    this.logger.debug(`Created MS Calendar event: ${msEvent.id}`);

    return {
      success: true,
      externalId: msEvent.id,
    };
  }

  private handleCancellation(_data: AppointmentEventData, _calendarId: string): EventHandlerResult {
    // TODO: Implement plugin metadata storage for appointments to track external event IDs
    this.logger.debug('No external event ID found, skipping MS Calendar deletion');
    return { success: true };
  }
}
