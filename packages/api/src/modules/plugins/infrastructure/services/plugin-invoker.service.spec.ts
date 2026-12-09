import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';

import { AuditService } from '../../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../../audit/constants/audit.constants';
import { PluginEventType, PluginIdEnum } from '../../constants/plugin.constants';
import type {
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../interfaces/event-handler.interface';
import { PluginInvokerService } from './plugin-invoker.service';
import { PluginConfigService } from './plugin-config.service';
import { PluginDataService } from './plugin-data.service';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginContextFactory } from './plugin-context.factory';

describe('PluginInvokerService', () => {
  let service: PluginInvokerService;
  let mockEventEmitter: jest.Mocked<EventEmitter2>;
  let mockPluginConfigService: jest.Mocked<PluginConfigService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockPluginDataService: jest.Mocked<PluginDataService>;
  let mockRegistry: jest.Mocked<PluginRegistryService>;
  let mockContextFactory: jest.Mocked<PluginContextFactory>;

  const mockHandlerInstance: jest.Mocked<IPluginEventHandler> = {
    handle: jest.fn(),
  };

  const mockHandlerMetadata = {
    pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
    events: [PluginEventType.APPOINTMENT_CREATED],
  };

  beforeEach(async () => {
    mockRegistry = {
      getEventHandlersForEvent: jest.fn().mockReturnValue([
        {
          metadata: mockHandlerMetadata,
          metatype: class TestHandler {},
          instance: mockHandlerInstance,
        },
      ]),
      getDataProviders: jest.fn().mockReturnValue([]),
      getHealthProviders: jest.fn().mockReturnValue([]),
      getAllPlugins: jest.fn().mockReturnValue([]),
      isReady: jest.fn().mockReturnValue(true),
      getStatus: jest.fn().mockReturnValue('ready'),
      markReady: jest.fn(),
      markError: jest.fn(),
    } as unknown as jest.Mocked<PluginRegistryService>;

    mockEventEmitter = {
      emit: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
    } as unknown as jest.Mocked<EventEmitter2>;

    mockPluginConfigService = {
      getEffectiveConfig: jest.fn(),
    } as unknown as jest.Mocked<PluginConfigService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockPluginDataService = {
      set: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(null),
      getAll: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue(undefined),
      findByValue: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<PluginDataService>;

    const mockContext = {
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config: { apiKey: 'test-key' },
      logger: new Logger('test'),
      data: {
        get: jest.fn(),
        set: jest.fn(),
        delete: jest.fn(),
        getAll: jest.fn(),
        findByValue: jest.fn(),
      },
      internalData: { get: jest.fn(), update: jest.fn(), set: jest.fn(), clear: jest.fn() },
      i18n: { t: jest.fn() },
    };

    mockContextFactory = {
      create: jest.fn().mockReturnValue(mockContext),
    } as unknown as jest.Mocked<PluginContextFactory>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PluginInvokerService,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: PluginConfigService, useValue: mockPluginConfigService },
        { provide: PluginDataService, useValue: mockPluginDataService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: PluginRegistryService, useValue: mockRegistry },
        { provide: PluginContextFactory, useValue: mockContextFactory },
      ],
    }).compile();

    service = module.get<PluginInvokerService>(PluginInvokerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should set up event listeners', async () => {
      await service.onModuleInit();

      const eventTypeCount = Object.values(PluginEventType).length;
      expect(mockEventEmitter.on).toHaveBeenCalledTimes(eventTypeCount);
    });
  });

  describe('onModuleDestroy', () => {
    it('should remove all event listeners', async () => {
      await service.onModuleInit();

      await service.onModuleDestroy();

      expect(mockEventEmitter.off).toHaveBeenCalled();
    });
  });

  describe('emit', () => {
    it('should construct payload with correct fields and emit event', () => {
      const eventType = PluginEventType.APPOINTMENT_CREATED;
      const data = {
        organizationId: 'org-1',
        calendarId: 'cal-1',
        data: { appointmentId: 'apt-1' },
        actor: { type: 'user' as const, userId: 'user-1' },
      };

      service.emit(eventType, data);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        eventType,
        expect.objectContaining({
          eventType,
          organizationId: 'org-1',
          calendarId: 'cal-1',
          data: { appointmentId: 'apt-1' },
          actor: { type: 'user', userId: 'user-1' },
          timestamp: expect.any(Date),
        }),
      );
    });

    it('should emit event without calendarId when not provided', () => {
      const eventType = PluginEventType.APPOINTMENT_CANCELLED;
      const data = {
        organizationId: 'org-1',
        data: { reason: 'no show' },
        actor: { type: 'system' as const },
      };

      service.emit(eventType, data);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        eventType,
        expect.objectContaining({
          eventType,
          organizationId: 'org-1',
          calendarId: undefined,
          data: { reason: 'no show' },
        }),
      );
    });
  });

  describe('handleEvent (invoked via listener)', () => {
    let capturedListener: (payload: PluginEventPayload) => void;

    const mockPayload: PluginEventPayload = {
      eventType: PluginEventType.APPOINTMENT_CREATED,
      timestamp: new Date(),
      organizationId: 'org-1',
      calendarId: 'cal-1',
      data: { appointmentId: 'apt-1' },
      actor: { type: 'user', userId: 'user-1' },
    };

    beforeEach(async () => {
      mockEventEmitter.on.mockImplementation((event: any, listener: any) => {
        if (event === (PluginEventType.APPOINTMENT_CREATED as string)) {
          capturedListener = listener as (payload: PluginEventPayload) => void;
        }
        return mockEventEmitter;
      });

      await service.onModuleInit();
    });

    it('should invoke handler when plugin config is found', async () => {
      const successResult: EventHandlerResult = { success: true, externalId: 'ext-1' };
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        calendarId: 'cal-1',
        config: { apiKey: 'test-key' },
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue(successResult);

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockPluginConfigService.getEffectiveConfig).toHaveBeenCalledWith(
        PluginIdEnum.MICROSOFT_CALENDAR,
        'org-1',
        'cal-1',
      );
      expect(mockHandlerInstance.handle).toHaveBeenCalledWith(
        mockPayload,
        expect.objectContaining({
          pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          organizationId: 'org-1',
          calendarId: 'cal-1',
          config: { apiKey: 'test-key' },
        }),
      );
    });

    it('should skip handler when plugin is not enabled (config is null)', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
    });

    it('should log audit on successful handler execution', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: { key: 'val' },
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue({ success: true, externalId: 'ext-123' });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.PLUGIN.EXECUTED,
          resourceType: 'plugin',
          resourceId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should log audit with FAILURE status when handler throws an error', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockRejectedValue(new Error('API connection failed'));

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.PLUGIN.FAILED,
          resourceType: 'plugin',
          resourceId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: AuditStatus.FAILURE,
          metadata: expect.objectContaining({
            error: 'API connection failed',
          }),
        }),
      );
    });

    it('should log audit when handler returns a failure result', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue({
        success: false,
        error: 'Calendar not found',
      });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.PLUGIN.EXECUTED,
          status: AuditStatus.FAILURE,
          metadata: expect.objectContaining({
            error: 'Calendar not found',
          }),
        }),
      );
    });

    it('should skip handler when plugin is not ready', async () => {
      mockRegistry.isReady.mockReturnValue(false);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
    });
  });

  describe('dispatchEvent', () => {
    const eventData = {
      organizationId: 'org-1',
      calendarId: 'cal-1',
      data: { appointmentId: 'apt-1' },
      actor: { type: 'system' as const },
    };

    const enabledConfig = {
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config: {},
      isEnabled: true,
    };

    it('awaits the handler and reports success', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(enabledConfig);
      mockHandlerInstance.handle.mockResolvedValue({ success: true });

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(mockHandlerInstance.handle).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: PluginEventType.APPOINTMENT_CREATED,
          organizationId: 'org-1',
          calendarId: 'cal-1',
        }),
        expect.anything(),
      );
      expect(outcomes).toEqual([
        { pluginId: PluginIdEnum.MICROSOFT_CALENDAR, status: 'succeeded' },
      ]);
    });

    it('reports skipped when the plugin is not enabled for the calendar', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(outcomes).toEqual([{ pluginId: PluginIdEnum.MICROSOFT_CALENDAR, status: 'skipped' }]);
    });

    it('reports failed with the handler error', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(enabledConfig);
      mockHandlerInstance.handle.mockResolvedValue({ success: false, error: 'Calendar not found' });

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(outcomes).toEqual([
        {
          pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: 'failed',
          error: 'Calendar not found',
        },
      ]);
    });

    it('reports failed when the handler throws', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(enabledConfig);
      mockHandlerInstance.handle.mockRejectedValue(new Error('Graph timeout'));

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(outcomes).toEqual([
        { pluginId: PluginIdEnum.MICROSOFT_CALENDAR, status: 'failed', error: 'Graph timeout' },
      ]);
    });

    it('reports skipped when a plugin that is not ready is not enabled for the calendar', async () => {
      mockRegistry.isReady.mockReturnValue(false);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
      expect(outcomes).toEqual([{ pluginId: PluginIdEnum.MICROSOFT_CALENDAR, status: 'skipped' }]);
    });

    it('reports unavailable when an enabled plugin is not ready', async () => {
      mockRegistry.isReady.mockReturnValue(false);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(enabledConfig);

      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData);

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
      expect(outcomes).toEqual([
        expect.objectContaining({
          pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: 'unavailable',
        }),
      ]);
    });

    it('does not run handlers listed as already completed', async () => {
      const outcomes = await service.dispatchEvent(PluginEventType.APPOINTMENT_CREATED, eventData, [
        PluginIdEnum.MICROSOFT_CALENDAR,
      ]);

      expect(mockPluginConfigService.getEffectiveConfig).not.toHaveBeenCalled();
      expect(outcomes).toEqual([]);
    });
  });

  describe('hasConnectedCalendarSync', () => {
    const syncHandler = (pluginId: PluginIdEnum, active: jest.Mock) => ({
      metadata: { pluginId, events: [PluginEventType.APPOINTMENT_CREATED] },
      metatype: class SyncHandler {},
      instance: { handle: jest.fn(), isCalendarSyncActive: active },
    });

    const enabledConfig = (pluginId: PluginIdEnum) => ({
      pluginId,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config: {},
      isEnabled: true,
    });

    it('is true when an enabled calendar sync handler reports an active connection', async () => {
      const googleActive = jest.fn().mockResolvedValue(false);
      const microsoftActive = jest.fn().mockResolvedValue(true);
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        {
          metadata: mockHandlerMetadata,
          metatype: class PlainHandler {},
          instance: { handle: jest.fn() },
        },
        syncHandler(PluginIdEnum.GOOGLE_CALENDAR, googleActive),
        syncHandler(PluginIdEnum.MICROSOFT_CALENDAR, microsoftActive),
      ] as never);
      mockPluginConfigService.getEffectiveConfig.mockImplementation((pluginId) =>
        Promise.resolve(enabledConfig(pluginId)),
      );

      await expect(service.hasConnectedCalendarSync('org-1', 'cal-1')).resolves.toBe(true);
      expect(mockRegistry.getEventHandlersForEvent).toHaveBeenCalledWith(
        PluginEventType.APPOINTMENT_CREATED,
      );
      expect(googleActive).toHaveBeenCalled();
      expect(microsoftActive).toHaveBeenCalled();
      expect(mockPluginConfigService.getEffectiveConfig).toHaveBeenCalledTimes(2);
    });

    it('is false when no sync plugin is enabled for the calendar', async () => {
      const active = jest.fn().mockResolvedValue(true);
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        syncHandler(PluginIdEnum.MICROSOFT_CALENDAR, active),
      ] as never);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      await expect(service.hasConnectedCalendarSync('org-1', 'cal-1')).resolves.toBe(false);
      expect(active).not.toHaveBeenCalled();
    });

    it('treats a failing connection check as not connected', async () => {
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        syncHandler(
          PluginIdEnum.MICROSOFT_CALENDAR,
          jest.fn().mockRejectedValue(new Error('boom')),
        ),
      ] as never);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(
        enabledConfig(PluginIdEnum.MICROSOFT_CALENDAR),
      );

      await expect(service.hasConnectedCalendarSync('org-1', 'cal-1')).resolves.toBe(false);
    });

    it('skips plugins that are not ready', async () => {
      const active = jest.fn().mockResolvedValue(true);
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        syncHandler(PluginIdEnum.MICROSOFT_CALENDAR, active),
      ] as never);
      mockRegistry.isReady.mockReturnValue(false);

      await expect(service.hasConnectedCalendarSync('org-1', 'cal-1')).resolves.toBe(false);
      expect(active).not.toHaveBeenCalled();
    });
  });

  describe('resolveCalendarAccountEmails', () => {
    const emailHandler = (pluginId: PluginIdEnum, resolve: jest.Mock) => ({
      metadata: { pluginId, events: [PluginEventType.APPOINTMENT_CREATED] },
      metatype: class EmailHandler {},
      instance: { handle: jest.fn(), resolveCalendarAccountEmail: resolve },
    });

    it('collects the account emails of every enabled plugin and skips failures', async () => {
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        {
          metadata: mockHandlerMetadata,
          metatype: class PlainHandler {},
          instance: { handle: jest.fn() },
        },
        emailHandler(PluginIdEnum.GOOGLE_CALENDAR, jest.fn().mockResolvedValue('anna@gmail.test')),
        emailHandler(
          PluginIdEnum.MICROSOFT_CALENDAR,
          jest.fn().mockRejectedValue(new Error('boom')),
        ),
        emailHandler(PluginIdEnum.DISCORD, jest.fn().mockResolvedValue(null)),
      ] as never);
      mockPluginConfigService.getEffectiveConfig.mockImplementation((pluginId) =>
        Promise.resolve({
          pluginId,
          organizationId: 'org-1',
          calendarId: 'cal-1',
          config: {},
          isEnabled: true,
        }),
      );

      await expect(service.resolveCalendarAccountEmails('org-1', 'cal-1')).resolves.toEqual([
        'anna@gmail.test',
      ]);
      expect(mockPluginConfigService.getEffectiveConfig).toHaveBeenCalledTimes(3);
    });

    it('returns no emails when the plugins are not enabled', async () => {
      const resolve = jest.fn().mockResolvedValue('anna@acme.test');
      mockRegistry.getEventHandlersForEvent.mockReturnValue([
        emailHandler(PluginIdEnum.MICROSOFT_CALENDAR, resolve),
      ] as never);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      await expect(service.resolveCalendarAccountEmails('org-1', 'cal-1')).resolves.toEqual([]);
      expect(resolve).not.toHaveBeenCalled();
    });
  });

  describe('external availability provider isolation', () => {
    const start = new Date('2030-01-07T00:00:00.000Z');
    const end = new Date('2030-01-07T23:59:59.999Z');

    const busySlot = {
      start: new Date('2030-01-07T10:00:00.000Z'),
      end: new Date('2030-01-07T11:00:00.000Z'),
      source: 'google-calendar',
    };

    function provider(pluginId: PluginIdEnum, instance: Record<string, unknown>) {
      return { metadata: { pluginId }, instance };
    }

    beforeEach(() => {
      mockRegistry.isReady.mockReturnValue(true);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        calendarId: 'cal-1',
        config: {},
        isEnabled: true,
      });
    });

    it('keeps a healthy provider busy slots when another provider fails', async () => {
      mockRegistry.getDataProviders.mockReturnValue([
        provider(PluginIdEnum.MICROSOFT_CALENDAR, {
          getBusySlots: jest.fn().mockRejectedValue(new Error('graph down')),
        }),
        provider(PluginIdEnum.GOOGLE_CALENDAR, {
          getBusySlots: jest.fn().mockResolvedValue([busySlot]),
        }),
      ] as never);

      const result = await service.getExternalBusySlots('org-1', 'cal-1', start, end);

      expect(result.items).toEqual([busySlot]);
      expect(result.failures).toHaveLength(1);
      expect(result.failures[0].pluginId).toBe(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(result.failures[0].error.message).toBe('graph down');
    });

    it('reports no failures when every provider succeeds', async () => {
      mockRegistry.getDataProviders.mockReturnValue([
        provider(PluginIdEnum.GOOGLE_CALENDAR, {
          getBusySlots: jest.fn().mockResolvedValue([busySlot]),
        }),
      ] as never);

      const result = await service.getExternalBusySlots('org-1', 'cal-1', start, end);

      expect(result).toEqual({ items: [busySlot], failures: [] });
    });

    it('returns an empty result when no providers are registered', async () => {
      mockRegistry.getDataProviders.mockReturnValue([]);

      await expect(service.getExternalBusySlots('org-1', 'cal-1', start, end)).resolves.toEqual({
        items: [],
        failures: [],
      });
    });

    it('does not treat a disabled plugin as a failure', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);
      mockRegistry.getDataProviders.mockReturnValue([
        provider(PluginIdEnum.MICROSOFT_CALENDAR, {
          getBusySlots: jest.fn().mockResolvedValue([busySlot]),
        }),
      ] as never);

      const result = await service.getExternalBusySlots('org-1', 'cal-1', start, end);

      expect(result).toEqual({ items: [], failures: [] });
    });

    it('only queries providers that support available windows', async () => {
      const windows = [{ start, end, source: 'microsoft-calendar' }];
      mockRegistry.getDataProviders.mockReturnValue([
        provider(PluginIdEnum.GOOGLE_CALENDAR, { getBusySlots: jest.fn() }),
        provider(PluginIdEnum.MICROSOFT_CALENDAR, {
          getBusySlots: jest.fn(),
          getAvailableWindows: jest.fn().mockResolvedValue(windows),
        }),
      ] as never);

      const result = await service.getExternalAvailableWindows('org-1', 'cal-1', start, end);

      expect(result).toEqual({ items: windows, failures: [] });
    });
  });
});
