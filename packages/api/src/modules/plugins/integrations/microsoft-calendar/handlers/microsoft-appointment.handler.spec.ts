import { Logger } from '@nestjs/common';

import type { Appointment } from '../../../../appointments/entities/appointment.entity';
import { AppointmentGroupRole } from '../../../../appointments/enums/appointment-group-role.enum';
import type { Calendar } from '../../../../calendars/entities/calendar.entity';
import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import type {
  AppointmentEventData,
  AppointmentGroupEventData,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import type { MicrosoftGraphService } from '../services/microsoft-graph.service';
import type { MicrosoftCalendarPluginConfig } from '../types/microsoft-calendar.types';
import { MicrosoftAppointmentHandler } from './microsoft-appointment.handler';

describe('MicrosoftAppointmentHandler', () => {
  let handler: MicrosoftAppointmentHandler;
  let graphService: {
    isConnected: jest.Mock;
    createEvent: jest.Mock;
    updateEvent: jest.Mock;
    deleteEvent: jest.Mock;
    getOAuthStatus: jest.Mock;
  };

  const eventData: AppointmentEventData = {
    appointment: {
      id: 'appointment-1',
      start: new Date('2026-06-15T10:00:00Z'),
      end: new Date('2026-06-15T11:00:00Z'),
      createdAt: new Date('2026-06-01T08:00:00Z'),
      attendeeInfo: { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' },
    } as unknown as Appointment,
    calendar: {
      id: 'cal-entity-1',
      name: 'Main Calendar',
      timezone: 'Europe/Berlin',
    } as unknown as Calendar,
  };

  const createPayload = (eventType: PluginEventType): PluginEventPayload<AppointmentEventData> => ({
    eventType,
    timestamp: new Date(),
    organizationId: 'org-1',
    calendarId: 'cal-1',
    data: eventData,
    actor: { type: 'system' },
  });

  const createContext = (
    storedExternalId: string | null = null,
    config: MicrosoftCalendarPluginConfig = {},
  ): PluginContext<MicrosoftCalendarPluginConfig> =>
    ({
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config,
      logger: new Logger('test'),
      data: {
        get: jest.fn().mockResolvedValue(storedExternalId),
        set: jest.fn().mockResolvedValue(undefined),
        delete: jest.fn().mockResolvedValue(undefined),
        getAll: jest.fn().mockResolvedValue({}),
        findByValue: jest.fn().mockResolvedValue(null),
      },
      internalData: { get: jest.fn(), update: jest.fn(), set: jest.fn(), clear: jest.fn() },
      i18n: { t: jest.fn().mockImplementation((key: string) => key) },
    }) as unknown as PluginContext<MicrosoftCalendarPluginConfig>;

  beforeEach(() => {
    graphService = {
      isConnected: jest.fn().mockResolvedValue(true),
      createEvent: jest.fn().mockResolvedValue({ id: 'ms-event-1' }),
      updateEvent: jest.fn().mockResolvedValue({ id: 'ms-event-1' }),
      deleteEvent: jest.fn().mockResolvedValue(undefined),
      getOAuthStatus: jest.fn().mockResolvedValue({ connected: true, email: 'zoe@acme.test' }),
    };
    handler = new MicrosoftAppointmentHandler(graphService as unknown as MicrosoftGraphService);
  });

  describe('isCalendarSyncActive', () => {
    it('reports the Graph connection of the calendar', async () => {
      await expect(handler.isCalendarSyncActive(createContext())).resolves.toBe(true);
      expect(graphService.isConnected).toHaveBeenCalledWith('cal-1');

      graphService.isConnected.mockResolvedValue(false);
      await expect(handler.isCalendarSyncActive(createContext())).resolves.toBe(false);
    });

    it('is false when sync is disabled or no calendar is in context', async () => {
      await expect(
        handler.isCalendarSyncActive(createContext(null, { syncEnabled: false })),
      ).resolves.toBe(false);

      const ctx = createContext();
      ctx.calendarId = undefined;
      await expect(handler.isCalendarSyncActive(ctx)).resolves.toBe(false);
      expect(graphService.isConnected).not.toHaveBeenCalled();
    });
  });

  describe('appointment created', () => {
    it('creates the event with the appointment id as transaction id', async () => {
      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED),
        createContext(),
      );

      expect(graphService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({ transactionId: 'appointment-1' }),
      );
      expect(result).toEqual({ success: true, externalId: 'ms-event-1' });
    });

    it('stores the Teams link of the created event', async () => {
      graphService.createEvent.mockResolvedValue({
        id: 'ms-event-1',
        onlineMeetingUrl: 'https://teams.test/m',
      });
      const ctx = createContext(null, { createTeamsMeeting: true });

      await handler.handle(createPayload(PluginEventType.APPOINTMENT_CREATED), ctx);

      expect(ctx.data.set).toHaveBeenCalledWith(
        'appointment-1',
        'onlineMeetingUrl',
        'https://teams.test/m',
      );
    });

    it('skips the create when an event is already stored for the appointment', async () => {
      const ctx = createContext('ms-event-existing');

      const result = await handler.handle(createPayload(PluginEventType.APPOINTMENT_CREATED), ctx);

      expect(ctx.data.get).toHaveBeenCalledWith('appointment-1', 'externalId');
      expect(graphService.createEvent).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true, externalId: 'ms-event-existing' });
    });

    it('reports a Graph failure so the sync is retried', async () => {
      graphService.createEvent.mockRejectedValue(new Error('Graph 503'));

      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CREATED),
        createContext(),
      );

      expect(result).toEqual({ success: false, error: 'Graph 503' });
    });
  });

  describe('appointment confirmed', () => {
    it('updates the stored event to busy', async () => {
      const result = await handler.handle(
        createPayload(PluginEventType.APPOINTMENT_CONFIRMED),
        createContext('ms-event-1'),
      );

      expect(graphService.updateEvent).toHaveBeenCalledWith(
        'cal-1',
        'ms-event-1',
        expect.objectContaining({ showAs: 'busy' }),
      );
      expect(graphService.createEvent).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });

    it('creates the missing event with the appointment id as transaction id', async () => {
      await handler.handle(createPayload(PluginEventType.APPOINTMENT_CONFIRMED), createContext());

      expect(graphService.createEvent).toHaveBeenCalledWith(
        'cal-1',
        undefined,
        expect.objectContaining({ transactionId: 'appointment-1', showAs: 'busy' }),
      );
    });
  });

  it('skips calendars without a connected Microsoft account', async () => {
    graphService.isConnected.mockResolvedValue(false);

    const result = await handler.handle(
      createPayload(PluginEventType.APPOINTMENT_CREATED),
      createContext(),
    );

    expect(graphService.createEvent).not.toHaveBeenCalled();
    expect(result).toEqual({ success: true });
  });

  describe('resolveCalendarAccountEmail', () => {
    it('returns the connected Microsoft account email', async () => {
      await expect(handler.resolveCalendarAccountEmail(createContext())).resolves.toBe(
        'zoe@acme.test',
      );
      expect(graphService.getOAuthStatus).toHaveBeenCalledWith('cal-1');
    });

    it('returns null when no account is connected', async () => {
      graphService.getOAuthStatus.mockResolvedValue({ connected: false });

      await expect(handler.resolveCalendarAccountEmail(createContext())).resolves.toBeNull();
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
          emails: ['anna@acme.test', 'jane@example.com'],
        },
      ],
    });

    const createGroupPayload = (
      eventType: PluginEventType,
      groupData: AppointmentGroupEventData,
    ): PluginEventPayload<AppointmentEventData> => ({
      ...createPayload(eventType),
      data: { ...eventData, group: groupData },
    });

    it('invites the participants and the customer to the single host event', async () => {
      await handler.handle(
        createGroupPayload(PluginEventType.APPOINTMENT_CREATED, group(AppointmentGroupRole.HOST)),
        createContext(null, { inviteAttendees: true }),
      );

      const request = graphService.createEvent.mock.calls[0][2];
      expect(request.attendees).toEqual([
        { emailAddress: { address: 'anna@acme.test' }, type: 'required' },
        { emailAddress: { address: 'jane@example.com' }, type: 'required' },
      ]);
      expect(request.subject).toBe('Jane Doe - Zoe and Anna');
    });

    it('fills the group title variable and lists the members in the body', async () => {
      await handler.handle(
        createGroupPayload(PluginEventType.APPOINTMENT_CREATED, group(AppointmentGroupRole.HOST)),
        createContext(null, { subjectTemplate: '{attendeeName} | {groupTitle}' }),
      );

      const request = graphService.createEvent.mock.calls[0][2];
      expect(request.subject).toBe('Jane Doe | Zoe and Anna');
      expect(request.body).toContain('eventBody.groupMembers');
      expect(request.body).toContain('Zoe, Anna');
    });

    it('invites only the participants when attendee invites are off', async () => {
      await handler.handle(
        createGroupPayload(PluginEventType.APPOINTMENT_CREATED, group(AppointmentGroupRole.HOST)),
        createContext(),
      );

      expect(graphService.createEvent.mock.calls[0][2].attendees).toEqual([
        { emailAddress: { address: 'anna@acme.test' }, type: 'required' },
        { emailAddress: { address: 'jane@example.com' }, type: 'required' },
      ]);
    });

    it.each([PluginEventType.APPOINTMENT_CREATED, PluginEventType.APPOINTMENT_CONFIRMED])(
      'skips %s for participants covered by the host event',
      async (eventType) => {
        const result = await handler.handle(
          createGroupPayload(eventType, group(AppointmentGroupRole.PARTICIPANT)),
          createContext('ms-event-1', { inviteAttendees: true }),
        );

        expect(result).toEqual({ success: true });
        expect(graphService.createEvent).not.toHaveBeenCalled();
        expect(graphService.updateEvent).not.toHaveBeenCalled();
      },
    );

    it('cancels a participant event only when the participant has its own event', async () => {
      const payload = createGroupPayload(
        PluginEventType.APPOINTMENT_CANCELLED,
        group(AppointmentGroupRole.PARTICIPANT),
      );

      await handler.handle(payload, createContext());
      expect(graphService.deleteEvent).not.toHaveBeenCalled();

      await handler.handle(payload, createContext('ms-event-9'));
      expect(graphService.deleteEvent).toHaveBeenCalledWith('cal-1', 'ms-event-9');
    });

    it('creates its own event without the customer when the host has no sync', async () => {
      const result = await handler.handle(
        createGroupPayload(
          PluginEventType.APPOINTMENT_CREATED,
          group(AppointmentGroupRole.PARTICIPANT, false),
        ),
        createContext(null, { inviteAttendees: true }),
      );

      expect(result).toEqual({ success: true, externalId: 'ms-event-1' });
      expect(graphService.createEvent.mock.calls[0][2].attendees).toBeUndefined();
    });
  });
});
