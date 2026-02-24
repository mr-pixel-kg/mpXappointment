import { Injectable, Logger } from '@nestjs/common';

import { DataProviderType, PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginDataProvider } from '../../../infrastructure/decorators/data-provider.decorator';
import type {
  BusySlot,
  ICalendarAvailabilityProvider,
  ProviderContext,
} from '../../../infrastructure/interfaces/data-provider.interface';
import { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type { MicrosoftCalendarPluginConfig } from '../types/microsoft-calendar.types';

@Injectable()
@PluginDataProvider({
  pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
  dataType: DataProviderType.CALENDAR_AVAILABILITY,
})
export class MicrosoftCalendarAvailabilityProvider implements ICalendarAvailabilityProvider {
  private readonly logger = new Logger(MicrosoftCalendarAvailabilityProvider.name);

  constructor(private readonly graphService: MicrosoftGraphService) {}

  async getBusySlots(context: ProviderContext, start: Date, end: Date): Promise<BusySlot[]> {
    const calendarId = context.calendarId;

    if (!calendarId) {
      this.logger.warn('No calendar ID in provider context, returning empty busy slots');
      return [];
    }

    const config = context.config as MicrosoftCalendarPluginConfig;
    if (config.syncEnabled === false) {
      this.logger.debug('MS Calendar sync is disabled, returning empty busy slots');
      return [];
    }

    const isConnected = await this.graphService.isConnected(calendarId);
    if (!isConnected) {
      this.logger.debug(
        'No Microsoft account connected for this calendar, returning empty busy slots',
      );
      return [];
    }

    this.logger.debug(
      `Fetching MS Calendar busy slots for calendar ${calendarId} from ${start.toISOString()} to ${end.toISOString()}`,
    );

    try {
      const busySlots = await this.graphService.getBusySlots(calendarId, start, end);

      return busySlots.map((slot) => ({
        ...slot,
        source: PluginIdEnum.MICROSOFT_CALENDAR,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to fetch MS Calendar busy slots: ${errorMessage}`, error);
      throw error;
    }
  }
}
