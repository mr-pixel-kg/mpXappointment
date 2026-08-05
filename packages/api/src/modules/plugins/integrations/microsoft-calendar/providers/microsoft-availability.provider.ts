import { Injectable } from '@nestjs/common';

import { DataProviderType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginDataProvider } from '../../../infrastructure/decorators/data-provider.decorator';
import type {
  BusySlot,
  ICalendarAvailabilityProvider,
} from '../../../infrastructure/interfaces/data-provider.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type { MicrosoftCalendarPluginConfig } from '../types/microsoft-calendar.types';
import { toBusySlots } from '../utils/busy-slot-filter';

@Injectable()
@PluginDataProvider({
  pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
  dataType: DataProviderType.CALENDAR_AVAILABILITY,
})
export class MicrosoftCalendarAvailabilityProvider
  implements ICalendarAvailabilityProvider<MicrosoftCalendarPluginConfig>
{
  constructor(private readonly graphService: MicrosoftGraphService) {}

  async getBusySlots(
    context: PluginContext<MicrosoftCalendarPluginConfig>,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const { calendarId, config, logger } = context;

    if (!calendarId) {
      logger.warn('No calendar ID in provider context, returning empty busy slots');
      return [];
    }

    if (config.availabilityEnabled === false) {
      logger.debug('MS Calendar availability blocking is disabled, returning empty busy slots');
      return [];
    }

    const isConnected = await this.graphService.isConnected(calendarId);
    if (!isConnected) {
      logger.debug('No Microsoft account connected for this calendar, returning empty busy slots');
      return [];
    }

    logger.debug(
      `Fetching MS Calendar busy slots for calendar ${calendarId} from ${start.toISOString()} to ${end.toISOString()}`,
    );

    try {
      const events = await this.graphService.getCalendarEvents(
        calendarId,
        config.calendarId,
        start,
        end,
      );

      const busySlots = toBusySlots(events, config);

      logger.debug(`${busySlots.length} of ${events.length} MS Calendar events block availability`);

      return busySlots;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Failed to fetch MS Calendar busy slots: ${errorMessage}`, error);
      throw error;
    }
  }
}
