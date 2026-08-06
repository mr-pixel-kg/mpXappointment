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
