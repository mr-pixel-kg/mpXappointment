import { Injectable } from '@nestjs/common';

import { AppointmentGroupRole } from '../../../../appointments/enums/appointment-group-role.enum';
import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginEventHandler } from '../../../infrastructure/decorators/event-handler.decorator';
import type {
  AppointmentEventData,
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import { DiscordWebhookService } from '../services/discord-webhook.service';
import type { DiscordPluginConfig } from '../types/discord.types';
import { buildDiscordPayload } from '../utils/embed-builder';

@Injectable()
@PluginEventHandler({
  pluginId: PluginIdEnum.DISCORD,
  events: [
    PluginEventType.APPOINTMENT_CREATED,
    PluginEventType.APPOINTMENT_CONFIRMED,
    PluginEventType.APPOINTMENT_CANCELLED,
    PluginEventType.APPOINTMENT_UPDATED,
  ],
})
export class DiscordAppointmentHandler
  implements IPluginEventHandler<AppointmentEventData, DiscordPluginConfig>
{
  constructor(private readonly webhookService: DiscordWebhookService) {}

  async handle(
    event: PluginEventPayload<AppointmentEventData>,
    ctx: PluginContext<DiscordPluginConfig>,
  ): Promise<EventHandlerResult> {
    const { config, logger } = ctx;

    const webhookUrl = config.calendarWebhookUrl || config.webhookUrl;
    if (!webhookUrl) {
      logger.debug('No webhook URL configured for Discord plugin, skipping');
      return { success: true };
    }

    if (event.data.group?.role === AppointmentGroupRole.PARTICIPANT && !config.calendarWebhookUrl) {
      logger.debug('Group participant is announced through the host appointment, skipping');
      return { success: true };
    }

    if (!this.isEventEnabled(event.eventType, config)) {
      logger.debug(`Discord notification disabled for event type: ${event.eventType}`);
      return { success: true };
    }

    try {
      const payload = buildDiscordPayload(event.eventType, event.data, config);
      await this.webhookService.sendWebhook(webhookUrl, payload);
      logger.debug(
        `Discord notification sent for ${event.eventType} (calendar: ${ctx.calendarId || 'org-level'})`,
      );
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Failed to send Discord notification: ${errorMessage}`, error);
      return { success: false, error: errorMessage };
    }
  }

  private isEventEnabled(eventType: PluginEventType, config: DiscordPluginConfig): boolean {
    switch (eventType) {
      case PluginEventType.APPOINTMENT_CREATED:
        return config.notifyOnCreated !== false;
      case PluginEventType.APPOINTMENT_CONFIRMED:
        return config.notifyOnConfirmed !== false;
      case PluginEventType.APPOINTMENT_CANCELLED:
        return config.notifyOnCancelled !== false;
      case PluginEventType.APPOINTMENT_UPDATED:
        return config.notifyOnUpdated !== false;
      default:
        return true;
    }
  }
}
