import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import {
  createMockAppointment,
  createMockCalendar,
  createMockOrganization,
} from '../../../test/factories';
import { createMockCalendarForm } from '../../../test/factories/calendar-form.factory';
import { createMockFormSubmission } from '../../../test/factories/form-submission.factory';
import type { CalendarMembersService } from '../../calendars/calendar-members.service';
import { PluginEventType } from '../../plugins/constants/plugin.constants';
import type { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import type { User } from '../../users/entities/user.entity';
import type { Appointment } from '../entities/appointment.entity';
import type { AppointmentGroup } from '../entities/appointment-group.entity';
import type { AppointmentCancellationToken } from '../entities/appointment-cancellation-token.entity';
import type { AppointmentConfirmationToken } from '../entities/appointment-confirmation-token.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { AppointmentEventDataBuilder } from './appointment-event-data.builder';
import { AppointmentUrlsService } from './appointment-urls.service';

describe('AppointmentEventDataBuilder', () => {
  let confirmationTokenRepository: MockRepository<AppointmentConfirmationToken>;
  let cancellationTokenRepository: MockRepository<AppointmentCancellationToken>;
  let builder: AppointmentEventDataBuilder;
  let calendarMembers: { getCalendarOwners: jest.Mock };
  let pluginInvoker: { resolveCalendarAccountEmails: jest.Mock };

  const buildAppointment = (allowCancellation = true): Appointment => {
    const calendar = createMockCalendar({
      organization: createMockOrganization({ slug: 'acme' }),
      slug: 'sales',
      allowCancellation,
    });
    const calendarForm = createMockCalendarForm({ calendar });
    return createMockAppointment({
      calendar,
      formSubmission: createMockFormSubmission({ calendarForm }),
      start: new Date('2030-01-01T10:00:00Z'),
      end: new Date('2030-01-01T10:45:00Z'),
      bookingInstance: null,
    });
  };

  beforeEach(() => {
    confirmationTokenRepository = createMockRepository<AppointmentConfirmationToken>();
    cancellationTokenRepository = createMockRepository<AppointmentCancellationToken>();
    confirmationTokenRepository.findOne!.mockResolvedValue({ token: 'conf-token' });
    cancellationTokenRepository.findOne!.mockResolvedValue({ token: 'cancel-token' });

    const config = {
      getOrThrow: jest.fn().mockReturnValue({ API_DASHBOARD_URL: 'https://dash.test' }),
    } as unknown as ConfigService;

    calendarMembers = { getCalendarOwners: jest.fn().mockResolvedValue([]) };
    pluginInvoker = { resolveCalendarAccountEmails: jest.fn().mockResolvedValue([]) };

    builder = new AppointmentEventDataBuilder(
      confirmationTokenRepository as unknown as Repository<AppointmentConfirmationToken>,
      cancellationTokenRepository as unknown as Repository<AppointmentCancellationToken>,
      new AppointmentUrlsService(config),
      calendarMembers as unknown as CalendarMembersService,
      pluginInvoker as unknown as PluginInvokerService,
    );
  });

  it('builds the created event with confirmation, cancellation and dashboard urls', async () => {
    const appointment = buildAppointment();

    const data = await builder.build(appointment, PluginEventType.APPOINTMENT_CREATED, {});

    expect(data.appointment).toBe(appointment);
    expect(data.organization).toEqual({
      id: appointment.calendar.organization.id,
      name: appointment.calendar.organization.name,
    });
    expect(data.calendarForm?.slotDuration).toBe(45);
    expect(data.formSubmission?.id).toBe(appointment.formSubmission!.id);
    expect(data.urls).toEqual({
      confirmationUrl: 'https://dash.test/confirm/conf-token',
      cancellationUrl: 'https://dash.test/cancel/cancel-token',
      dashboardUrl: 'https://dash.test/organizations/acme/calendars/sales/appointments',
    });
  });

  it('omits the confirmation url outside the created event', async () => {
    const data = await builder.build(buildAppointment(), PluginEventType.APPOINTMENT_CONFIRMED, {});

    expect(data.urls?.confirmationUrl).toBeUndefined();
    expect(data.urls?.cancellationUrl).toBe('https://dash.test/cancel/cancel-token');
  });

  it('omits the cancellation url when the policy disallows cancellation', async () => {
    const data = await builder.build(
      buildAppointment(false),
      PluginEventType.APPOINTMENT_CREATED,
      {},
    );

    expect(data.urls?.cancellationUrl).toBeUndefined();
    expect(cancellationTokenRepository.findOne).not.toHaveBeenCalled();
  });

  it('carries the reason and no token urls for cancellations', async () => {
    const data = await builder.build(buildAppointment(), PluginEventType.APPOINTMENT_CANCELLED, {
      reason: 'sick',
    });

    expect(data.reason).toBe('sick');
    expect(data.urls?.confirmationUrl).toBeUndefined();
    expect(data.urls?.cancellationUrl).toBeUndefined();
    expect(confirmationTokenRepository.findOne).not.toHaveBeenCalled();
  });

  it('prefers the booking instance base url for token links', async () => {
    const appointment = buildAppointment();
    appointment.bookingInstance = {
      baseUrl: 'https://book.acme.test',
    } as Appointment['bookingInstance'];

    const data = await builder.build(appointment, PluginEventType.APPOINTMENT_CREATED, {});

    expect(data.urls?.confirmationUrl).toBe('https://book.acme.test/confirm/conf-token');
    expect(data.urls?.dashboardUrl).toContain('https://dash.test/');
  });

  it('leaves the group out for standalone appointments', async () => {
    const data = await builder.build(buildAppointment(), PluginEventType.APPOINTMENT_CREATED, {});

    expect(data.group).toBeUndefined();
    expect(pluginInvoker.resolveCalendarAccountEmails).not.toHaveBeenCalled();
  });

  describe('group bookings', () => {
    const buildGroup = (role: AppointmentGroupRole, hostSyncConnected = true) => {
      const appointment = buildAppointment();
      appointment.calendar.name = 'Zoe';
      const hostCalendar = createMockCalendar({ name: 'Zoe' });
      hostCalendar.id = appointment.calendar.id;
      const anna = createMockCalendar({ name: 'Anna' });
      const ben = createMockCalendar({ name: 'Ben' });
      const members = [
        createMockAppointment({
          id: 'apt-ben',
          calendar: ben,
          groupRole: AppointmentGroupRole.PARTICIPANT,
        }),
        createMockAppointment({
          id: 'apt-host',
          calendar: hostCalendar,
          groupRole: AppointmentGroupRole.HOST,
        }),
        createMockAppointment({
          id: 'apt-anna',
          calendar: anna,
          groupRole: AppointmentGroupRole.PARTICIPANT,
        }),
      ];
      appointment.groupRole = role;
      appointment.group = {
        id: 'group-1',
        hostSyncConnected,
        groupBookingLink: null,
        appointments: members,
      } as unknown as AppointmentGroup;
      return { appointment, hostCalendar, anna, ben };
    };

    it('lists the participants with their connected account emails for the host', async () => {
      const { appointment, hostCalendar, anna, ben } = buildGroup(AppointmentGroupRole.HOST);
      pluginInvoker.resolveCalendarAccountEmails.mockImplementation(
        (_organizationId: string, calendarId: string) =>
          Promise.resolve(
            {
              [hostCalendar.id]: ['zoe@acme.test'],
              [anna.id]: ['anna@acme.test'],
              [ben.id]: ['Zoe@ACME.test', 'ben@acme.test'],
            }[calendarId] ?? [],
          ),
      );

      const data = await builder.build(appointment, PluginEventType.APPOINTMENT_CREATED, {});

      expect(data.group).toEqual({
        id: 'group-1',
        role: AppointmentGroupRole.HOST,
        title: 'Zoe, Anna und Ben',
        hostCalendarId: hostCalendar.id,
        hostSyncConnected: true,
        memberNames: ['Zoe', 'Anna', 'Ben'],
        participants: [
          {
            appointmentId: 'apt-anna',
            calendarId: anna.id,
            name: 'Anna',
            emails: ['anna@acme.test'],
          },
          { appointmentId: 'apt-ben', calendarId: ben.id, name: 'Ben', emails: ['ben@acme.test'] },
        ],
      });
      expect(pluginInvoker.resolveCalendarAccountEmails).toHaveBeenCalledWith(
        appointment.calendar.organization.id,
        hostCalendar.id,
      );
      expect(calendarMembers.getCalendarOwners).not.toHaveBeenCalled();
    });

    it('falls back to the calendar owners when a participant has no connected account', async () => {
      const { appointment, anna, ben } = buildGroup(AppointmentGroupRole.HOST, false);
      pluginInvoker.resolveCalendarAccountEmails.mockImplementation(
        (_organizationId: string, calendarId: string) =>
          Promise.resolve(calendarId === anna.id ? ['anna@acme.test'] : []),
      );
      calendarMembers.getCalendarOwners.mockImplementation((calendarId: string) =>
        Promise.resolve(
          calendarId === ben.id
            ? ([{ email: 'ben@acme.test' }, { email: 'ANNA@acme.test' }] as User[])
            : [],
        ),
      );

      const data = await builder.build(appointment, PluginEventType.APPOINTMENT_CANCELLED, {});

      expect(data.group?.hostSyncConnected).toBe(false);
      expect(data.group?.participants.map((participant) => participant.emails)).toEqual([
        ['anna@acme.test'],
        ['ben@acme.test'],
      ]);
      expect(calendarMembers.getCalendarOwners).toHaveBeenCalledTimes(1);
      expect(calendarMembers.getCalendarOwners).toHaveBeenCalledWith(ben.id);
    });

    it('skips email resolution for participant appointments', async () => {
      const { appointment, hostCalendar } = buildGroup(AppointmentGroupRole.PARTICIPANT);

      const data = await builder.build(appointment, PluginEventType.APPOINTMENT_CREATED, {});

      expect(data.group?.role).toBe(AppointmentGroupRole.PARTICIPANT);
      expect(data.group?.hostCalendarId).toBe(hostCalendar.id);
      expect(data.group?.participants.every((participant) => participant.emails.length === 0)).toBe(
        true,
      );
      expect(pluginInvoker.resolveCalendarAccountEmails).not.toHaveBeenCalled();
      expect(calendarMembers.getCalendarOwners).not.toHaveBeenCalled();
    });
  });
});
