import { Logger } from '@nestjs/common';

import { PluginIdEnum } from '../../../constants/plugin.constants';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type {
  MicrosoftCalendarEvent,
  MicrosoftCalendarPluginConfig,
} from '../types/microsoft-calendar.types';
import { MicrosoftCalendarAvailabilityProvider } from './microsoft-availability.provider';

describe('MicrosoftCalendarAvailabilityProvider', () => {
  let provider: MicrosoftCalendarAvailabilityProvider;
  let graphService: jest.Mocked<Pick<MicrosoftGraphService, 'isConnected' | 'getCalendarEvents'>>;

  const freeEvent: MicrosoftCalendarEvent = {
    start: new Date('2030-01-06T09:00:00.000Z'),
    end: new Date('2030-01-06T11:00:00.000Z'),
    showAs: 'free',
    isAllDay: false,
    isCancelled: false,
  };

  const busyEvent: MicrosoftCalendarEvent = {
    ...freeEvent,
    showAs: 'busy',
  };

  const context = (
    config: MicrosoftCalendarPluginConfig,
  ): PluginContext<MicrosoftCalendarPluginConfig> =>
    ({
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'calendar-1',
      config,
      logger: new Logger('test'),
    }) as PluginContext<MicrosoftCalendarPluginConfig>;

  const start = new Date('2030-01-06T00:00:00.000Z');
  const end = new Date('2030-01-06T23:59:59.999Z');

  beforeEach(() => {
    graphService = {
      isConnected: jest.fn().mockResolvedValue(true),
      getCalendarEvents: jest.fn().mockResolvedValue([freeEvent, busyEvent]),
    };

    provider = new MicrosoftCalendarAvailabilityProvider(
      graphService as unknown as MicrosoftGraphService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('getAvailableWindows', () => {
    it('returns nothing by default, without calling Graph', async () => {
      const result = await provider.getAvailableWindows(context({}), start, end);

      expect(result).toEqual([]);
      expect(graphService.getCalendarEvents).not.toHaveBeenCalled();
    });

    it('returns free events as windows when enabled', async () => {
      const result = await provider.getAvailableWindows(
        context({ freeAddsAvailability: true }),
        start,
        end,
      );

      expect(result).toHaveLength(1);
      expect(result[0].start.toISOString()).toBe('2030-01-06T09:00:00.000Z');
      expect(result[0].source).toBe(PluginIdEnum.MICROSOFT_CALENDAR);
    });

    it('returns nothing when availability blocking is disabled entirely', async () => {
      const result = await provider.getAvailableWindows(
        context({ freeAddsAvailability: true, availabilityEnabled: false }),
        start,
        end,
      );

      expect(result).toEqual([]);
      expect(graphService.getCalendarEvents).not.toHaveBeenCalled();
    });

    it('returns nothing when no Microsoft account is connected', async () => {
      graphService.isConnected.mockResolvedValue(false);

      const result = await provider.getAvailableWindows(
        context({ freeAddsAvailability: true }),
        start,
        end,
      );

      expect(result).toEqual([]);
      expect(graphService.getCalendarEvents).not.toHaveBeenCalled();
    });

    it('rethrows Graph failures so availability is never silently widened', async () => {
      graphService.getCalendarEvents.mockRejectedValue(new Error('graph down'));

      await expect(
        provider.getAvailableWindows(context({ freeAddsAvailability: true }), start, end),
      ).rejects.toThrow('graph down');
    });
  });

  describe('getBusySlots', () => {
    it('still blocks busy events while free adds availability', async () => {
      const result = await provider.getBusySlots(
        context({ freeAddsAvailability: true }),
        start,
        end,
      );

      expect(result).toHaveLength(1);
      expect(result[0].start.toISOString()).toBe('2030-01-06T09:00:00.000Z');
    });
  });
});
