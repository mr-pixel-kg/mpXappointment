import { Injectable } from '@nestjs/common';

import { DataProviderType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginDataProvider } from '../../../infrastructure/decorators/data-provider.decorator';
import type {
  BusySlot,
  ICalendarAvailabilityProvider,
} from '../../../infrastructure/interfaces/data-provider.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import { GoogleCalendarService } from '../services/google-calendar.service';
import type { GoogleCalendarPluginConfig } from '../types/google-calendar.types';

@Injectable()
@PluginDataProvider({
  pluginId: PluginIdEnum.GOOGLE_CALENDAR,
  dataType: DataProviderType.CALENDAR_AVAILABILITY,
})
export class GoogleCalendarAvailabilityProvider
  implements ICalendarAvailabilityProvider<GoogleCalendarPluginConfig>
{
  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  async getBusySlots(
    context: PluginContext<GoogleCalendarPluginConfig>,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const { calendarId, config, logger } = context;

    if (!calendarId) {
      logger.warn('No calendar ID in provider context, returning empty busy slots');
      return [];
    }

    if (config.syncEnabled === false) {
      logger.debug('Google Calendar sync is disabled, returning empty busy slots');
      return [];
    }

    const isConnected = await this.googleCalendarService.isConnected(calendarId);
    if (!isConnected) {
      logger.debug('No Google account connected for this calendar, returning empty busy slots');
      return [];
    }

    logger.debug(
      `Fetching Google Calendar busy slots for calendar ${calendarId} from ${start.toISOString()} to ${end.toISOString()}`,
    );

    try {
      const busySlots = await this.googleCalendarService.getBusySlots(
        calendarId,
        config.calendarId,
        start,
        end,
      );

      return busySlots.map((slot) => ({
        ...slot,
        source: PluginIdEnum.GOOGLE_CALENDAR,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Failed to fetch Google Calendar busy slots: ${errorMessage}`, error);
      throw error;
    }
  }
}
