import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import type { Appointment } from '../../../../appointments/entities/appointment.entity';
import { AppointmentGroupRole } from '../../../../appointments/enums/appointment-group-role.enum';
import { AppointmentTimeKind } from '../../../../appointments/enums/appointment-time-kind.enum';
import type { Calendar } from '../../../../calendars/entities/calendar.entity';
import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import type {
  AppointmentEventData,
  AppointmentGroupEventData,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import { GoogleCalendarService } from '../services/google-calendar.service';
import type { GoogleCalendarPluginConfig } from '../types/google-calendar.types';
import { GoogleAppointmentHandler } from './google-appointment.handler';

describe('GoogleAppointmentHandler', () => {
  let handler: GoogleAppointmentHandler;
  let mockGoogleCalendarService: jest.Mocked<GoogleCalendarService>;

  const createEventData = (overrides?: Partial<AppointmentEventData>): AppointmentEventData => ({
    appointment: {
      id: 'appointment-1',
      start: new Date('2026-06-15T10:00:00Z'),
      end: new Date('2026-06-15T11:00:00Z'),
      createdAt: new Date('2026-06-01T08:00:00Z'),
      attendeeInfo: {
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
      },
    } as unknown as Appointment,
    calendar: {
      id: 'cal-entity-1',
      name: 'Main Calendar',
      timezone: 'Europe/Berlin',
    } as unknown as Calendar,
    ...overrides,
  });

  const createAllDayEventData = (): AppointmentEventData => {
    const data = createEventData();
    return {
      ...data,
      appointment: {
        ...data.appointment,
        start: new Date('2026-06-14T22:00:00Z'),
        end: new Date('2026-06-17T22:00:00Z'),
        timeKind: AppointmentTimeKind.ALL_DAY,
        startDate: '2026-06-15',
        endDate: '2026-06-18',
      },
    };
  };

  const createPayload = (
    eventType: PluginEventType,
    data: AppointmentEventData,
  ): PluginEventPayload<AppointmentEventData> => ({
    eventType,
    timestamp: new Date(),
    organizationId: 'org-1',
    calendarId: 'cal-1',
    data,
    actor: { type: 'system' },
  });

  const createContext = (
    config: GoogleCalendarPluginConfig = {},
  ): PluginContext<GoogleCalendarPluginConfig> =>
    ({
      pluginId: PluginIdEnum.GOOGLE_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config,
      logger: new Logger('test'),
      data: {
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(undefined),
        delete: jest.fn().mockResolvedValue(undefined),
        getAll: jest.fn().mockResolvedValue({}),
        findByValue: jest.fn().mockResolvedValue(null),
      },
      internalData: {
        get: jest.fn(),
        update: jest.fn(),
        set: jest.fn(),
        clear: jest.fn(),
      },
      i18n: { t: jest.fn().mockImplementation((key: string) => key) },
    }) as unknown as PluginContext<GoogleCalendarPluginConfig>;

  beforeEach(async () => {
    mockGoogleCalendarService = {
      isConnected: jest.fn().mockResolvedValue(true),
      createEvent: jest.fn().mockResolvedValue({ id: 'google-event-1' }),
      updateEvent: jest.fn().mockResolvedValue({ id: 'google-event-1' }),
      deleteEvent: jest.fn().mockResolvedValue(undefined),
      getAccountEmail: jest.fn().mockResolvedValue('owner@example.com'),
      getEventAttendees: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<GoogleCalendarService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoogleAppointmentHandler,
        { provide: GoogleCalendarService, useValue: mockGoogleCalendarService },
      ],
    }).compile();

    handler = module.get<GoogleAppointmentHandler>(GoogleAppointmentHandler);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('isCalendarSyncActive', () => {
    it('reports the Google connection of the calendar', async () => {
      await expect(handler.isCalendarSyncActive(createContext())).resolves.toBe(true);
      expect(mockGoogleCalendarService.isConnected).toHaveBeenCalledWith('cal-1');

      mockGoogleCalendarService.isConnected.mockResolvedValue(false);
      await expect(handler.isCalendarSyncActive(createContext())).resolves.toBe(false);
    });

    it('is false when sync is disabled or no calendar is in context', async () => {
      await expect(
        handler.isCalendarSyncActive(createContext({ syncEnabled: false })),
      ).resolves.toBe(false);

      const ctx = createContext();
      ctx.calendarId = undefined;
      await expect(handler.isCalendarSyncActive(ctx)).resolves.toBe(false);
      expect(mockGoogleCalendarService.isConnected).not.toHaveBeenCalled();
    });
  });

  describe('guards', () => {
    it('skips when no calendar ID is in context', async () => {
      const ctx = createContext();
      ctx.calendarId = undefined;

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        ctx,
      );

      expect(result).toEqual({ success: true });
      expect(mockGoogleCalendarService.createEvent).not.toHaveBeenCalled();
    });

    it('skips when sync is disabled', async () => {
      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext({ syncEnabled: false }),
      );

      expect(result).toEqual({ success: true });
      expect(mockGoogleCalendarService.createEvent).not.toHaveBeenCalled();
    });

    it('skips when no Google account is connected', async () => {
      mockGoogleCalendarService.isConnected.mockResolvedValue(false);

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext(),
      );

      expect(result).toEqual({ success: true });
      expect(mockGoogleCalendarService.createEvent).not.toHaveBeenCalled();
    });
  });

  describe('appointment created', () => {
    it('uses the dashless appointment id as the Google event id and Meet request id', async () => {
      const data = createEventData();
      data.appointment = {
        ...data.appointment,
        id: '6F1C2B3A-0D4E-4F5A-8B9C-0123456789AB',
      };

      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, data),
        createContext({ createGoogleMeet: true }),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          eventId: '6f1c2b3a0d4e4f5a8b9c0123456789ab',
          meetRequestId: '6F1C2B3A-0D4E-4F5A-8B9C-0123456789AB',
        }),
      );
    });

    it('skips the create when an event is already stored for the appointment', async () => {
      const ctx = createContext();
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-existing');

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        ctx,
      );

      expect(ctx.data.get).toHaveBeenCalledWith('appointment-1', 'externalId');
      expect(mockGoogleCalendarService.createEvent).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true, externalId: 'google-event-existing' });
    });

    it('creates a tentative event when confirmation is pending', async () => {
      const data = createEventData({ urls: { confirmationUrl: 'https://confirm' } });

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, data),
        createContext({ calendarId: 'google-cal-1' }),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        'google-cal-1',
        expect.objectContaining({
          status: 'tentative',
          transparency: 'opaque',
          timeZone: 'Europe/Berlin',
          sendUpdates: 'none',
          attendees: [{ email: 'owner@example.com', responseStatus: 'tentative' }],
        }),
      );
      expect(result).toEqual({ success: true, externalId: 'google-event-1' });
    });

    it('creates a confirmed event when no confirmation is required', async () => {
      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext(),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          status: 'confirmed',
          attendees: [{ email: 'owner@example.com', responseStatus: 'accepted' }],
        }),
      );
    });

    it('passes the all-day interval for all-day appointments', async () => {
      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createAllDayEventData()),
        createContext(),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          allDay: { startDate: '2026-06-15', endDate: '2026-06-18' },
        }),
      );
    });

    it('leaves allDay undefined for timed appointments', async () => {
      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext(),
      );

      const eventData = mockGoogleCalendarService.createEvent.mock.calls[0][2];
      expect(eventData.allDay).toBeUndefined();
    });

    it('omits attendees when the account email is unknown', async () => {
      mockGoogleCalendarService.getAccountEmail.mockResolvedValue(null);

      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext(),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({ attendees: undefined }),
      );
    });

    it('requests a Google Meet conference and stores the meeting URL', async () => {
      mockGoogleCalendarService.createEvent.mockResolvedValue({
        id: 'google-event-1',
        onlineMeetingUrl: 'https://meet.google.com/abc',
      });
      const ctx = createContext({ createGoogleMeet: true });

      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        ctx,
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({ createMeet: true, meetRequestId: expect.any(String) }),
      );
      expect(ctx.data.set).toHaveBeenCalledWith(
        'appointment-1',
        'onlineMeetingUrl',
        'https://meet.google.com/abc',
      );
    });

    it('invites the attendee when configured', async () => {
      await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext({ inviteAttendees: true }),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          attendees: [
            { email: 'owner@example.com', responseStatus: 'accepted' },
            { email: 'jane@example.com', displayName: 'Jane Doe' },
          ],
          sendUpdates: 'all',
        }),
      );
    });
  });

  describe('appointment confirmed', () => {
    it('patches the existing event to confirmed and accepts the self attendee', async () => {
      const ctx = createContext({ calendarId: 'google-cal-1' });
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');
      mockGoogleCalendarService.getEventAttendees.mockResolvedValue([
        { email: 'owner@example.com', responseStatus: 'tentative' },
        { email: 'jane@example.com', displayName: 'Jane Doe', responseStatus: 'accepted' },
      ]);

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CONFIRMED, createEventData()),
        ctx,
      );

      expect(mockGoogleCalendarService.updateEvent).toHaveBeenCalledWith(
        'cal-1',
        'google-cal-1',
        'google-event-1',
        expect.objectContaining({
          status: 'confirmed',
          attendees: [
            { email: 'owner@example.com', responseStatus: 'accepted' },
            { email: 'jane@example.com', displayName: 'Jane Doe', responseStatus: 'accepted' },
          ],
        }),
      );
      expect(result).toEqual({ success: true });
    });

    it('creates a confirmed event when no external ID is stored', async () => {
      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CONFIRMED, createEventData()),
        createContext(),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({ status: 'confirmed' }),
      );
      expect(result).toEqual({ success: true, externalId: 'google-event-1' });
    });
  });

  describe('appointment cancelled', () => {
    it('skips when no external ID is stored', async () => {
      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CANCELLED, createEventData()),
        createContext(),
      );

      expect(result).toEqual({ success: true });
      expect(mockGoogleCalendarService.updateEvent).not.toHaveBeenCalled();
      expect(mockGoogleCalendarService.deleteEvent).not.toHaveBeenCalled();
    });

    it('marks the event as cancelled in cancel mode', async () => {
      const ctx = createContext({ cancellationBehavior: 'cancel', cancellationPrefix: '[OFF]' });
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CANCELLED, createEventData()),
        ctx,
      );

      expect(mockGoogleCalendarService.updateEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        'google-event-1',
        expect.objectContaining({
          summary: expect.stringContaining('[OFF]'),
          transparency: 'transparent',
          reminderEnabled: false,
        }),
      );
      expect(result).toEqual({ success: true });
    });

    it('treats an already deleted event as cancelled in cancel mode', async () => {
      const ctx = createContext({ cancellationBehavior: 'cancel' });
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');
      mockGoogleCalendarService.updateEvent.mockRejectedValue({ status: 404 });

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CANCELLED, createEventData()),
        ctx,
      );

      expect(result).toEqual({ success: true });
      expect(ctx.data.delete).toHaveBeenCalledWith('appointment-1');
    });

    it('deletes the event in delete mode', async () => {
      const ctx = createContext({ inviteAttendees: true });
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CANCELLED, createEventData()),
        ctx,
      );

      expect(mockGoogleCalendarService.deleteEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        'google-event-1',
        'all',
      );
      expect(ctx.data.delete).toHaveBeenCalledWith('appointment-1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('error handling', () => {
    it('returns a failure result when the Google API call fails', async () => {
      mockGoogleCalendarService.createEvent.mockRejectedValue(new Error('API unavailable'));

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED, createEventData()),
        createContext(),
      );

      expect(result).toEqual({ success: false, error: 'API unavailable' });
    });
  });

  describe('resolveCalendarAccountEmail', () => {
    it('returns the connected Google account email', async () => {
      await expect(handler.resolveCalendarAccountEmail(createContext())).resolves.toBe(
        'owner@example.com',
      );
    });

    it('returns null when no account is connected', async () => {
      mockGoogleCalendarService.isConnected.mockResolvedValue(false);

      await expect(handler.resolveCalendarAccountEmail(createContext())).resolves.toBeNull();
      expect(mockGoogleCalendarService.getAccountEmail).not.toHaveBeenCalled();
    });
  });

  describe('group bookings', () => {
    const group = (
      role: AppointmentGroupRole,
      hostSyncConnected = true,
    ): AppointmentGroupEventData => ({
      id: 'group-1',
      role,
      title: 'Zoe and Anna',
      hostCalendarId: 'cal-host',
      hostSyncConnected,
      memberNames: ['Zoe', 'Anna'],
      participants: [
        {
          appointmentId: 'appointment-2',
          calendarId: 'cal-anna',
          name: 'Anna',
          emails: ['anna@acme.test', 'OWNER@example.com'],
        },
      ],
    });

    it('invites the participants and sends updates even without attendee invites', async () => {
      await handler.handle(
        createPayload(
          PluginEventType.APPOINTMENT_CREATED,
          createEventData({ group: group(AppointmentGroupRole.HOST) }),
        ),
        createContext(),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          summary: 'Jane Doe - Zoe and Anna',
          attendees: [
            { email: 'owner@example.com', responseStatus: 'accepted' },
            { email: 'anna@acme.test' },
          ],
          sendUpdates: 'all',
        }),
      );
    });

    it('adds the customer to the host event when attendee invites are on', async () => {
      await handler.handle(
        createPayload(
          PluginEventType.APPOINTMENT_CREATED,
          createEventData({ group: group(AppointmentGroupRole.HOST) }),
        ),
        createContext({ inviteAttendees: true }),
      );

      expect(mockGoogleCalendarService.createEvent.mock.calls[0][2].attendees).toEqual([
        { email: 'owner@example.com', responseStatus: 'accepted' },
        { email: 'anna@acme.test' },
        { email: 'jane@example.com', displayName: 'Jane Doe' },
      ]);
    });

    it.each([PluginEventType.APPOINTMENT_CREATED, PluginEventType.APPOINTMENT_CONFIRMED])(
      'skips %s for participants covered by the host event',
      async (eventType) => {
        const ctx = createContext({ inviteAttendees: true });
        (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');

        const result = await handler.handle(
          createPayload(
            eventType,
            createEventData({ group: group(AppointmentGroupRole.PARTICIPANT) }),
          ),
          ctx,
        );

        expect(result).toEqual({ success: true });
        expect(mockGoogleCalendarService.createEvent).not.toHaveBeenCalled();
        expect(mockGoogleCalendarService.updateEvent).not.toHaveBeenCalled();
      },
    );

    it('creates its own event without the customer when the host has no sync', async () => {
      await handler.handle(
        createPayload(
          PluginEventType.APPOINTMENT_CREATED,
          createEventData({ group: group(AppointmentGroupRole.PARTICIPANT, false) }),
        ),
        createContext({ inviteAttendees: true }),
      );

      expect(mockGoogleCalendarService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({
          attendees: [{ email: 'owner@example.com', responseStatus: 'accepted' }],
          sendUpdates: 'none',
        }),
      );
    });

    it('notifies the invited participants when the host event is deleted', async () => {
      const ctx = createContext();
      (ctx.data.get as jest.Mock).mockResolvedValue('google-event-1');

      await handler.handle(
        createPayload(
          PluginEventType.APPOINTMENT_CANCELLED,
          createEventData({ group: group(AppointmentGroupRole.HOST) }),
        ),
        ctx,
      );

      expect(mockGoogleCalendarService.deleteEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        'google-event-1',
        'all',
      );
    });
  });
});
