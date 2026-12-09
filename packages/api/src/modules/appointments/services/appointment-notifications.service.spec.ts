import type { ConfigService } from '@nestjs/config';

import {
  createMockAppointment,
  createMockCalendar,
  createMockOrganization,
} from '../../../test/factories';
import type { CalendarMembersService } from '../../calendars/calendar-members.service';
import type { MailService } from '../../mail/mail.service';
import { PluginEventType } from '../../plugins/constants/plugin.constants';
import type { MeetingLinkService } from '../../plugins/infrastructure/services/meeting-link.service';
import type { Appointment } from '../entities/appointment.entity';
import type { AppointmentGroup } from '../entities/appointment-group.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import { AppointmentTimeKind } from '../enums/appointment-time-kind.enum';
import type { AppointmentEventDataBuilder } from './appointment-event-data.builder';
import { AppointmentNotificationsService } from './appointment-notifications.service';
import { AppointmentUrlsService } from './appointment-urls.service';

describe('AppointmentNotificationsService', () => {
  let mailService: {
    sendAppointmentCreatedEmail: jest.Mock;
    sendAppointmentConfirmedEmail: jest.Mock;
    sendAppointmentCancelledEmail: jest.Mock;
    sendAppointmentOwnerNotification: jest.Mock;
  };
  let calendarMembers: { getCalendarOwners: jest.Mock };
  let meetingLinks: { getOnlineMeetingUrl: jest.Mock };
  let eventDataBuilder: { findActiveTokens: jest.Mock };
  let service: AppointmentNotificationsService;

  const owner = { email: 'owner@example.com', firstName: 'Owner', lastName: 'User' };

  const buildAppointment = (overrides: Partial<Appointment> = {}): Appointment =>
    createMockAppointment({
      calendar: createMockCalendar({
        organization: createMockOrganization({ slug: 'acme' }),
        slug: 'sales',
        timezone: 'Europe/Berlin',
      }),
      formSubmission: null,
      bookingInstance: null,
      attendeeInfo: {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
      },
      ...overrides,
    });

  const decodeIcs = (attachment: { content: string }) =>
    Buffer.from(attachment.content, 'base64').toString('utf8');

  beforeEach(() => {
    mailService = {
      sendAppointmentCreatedEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentConfirmedEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentCancelledEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentOwnerNotification: jest.fn().mockResolvedValue(undefined),
    };
    calendarMembers = { getCalendarOwners: jest.fn().mockResolvedValue([owner]) };
    meetingLinks = { getOnlineMeetingUrl: jest.fn().mockResolvedValue('https://teams.test/m') };
    eventDataBuilder = {
      findActiveTokens: jest
        .fn()
        .mockResolvedValue({ confirmationToken: 'conf-token', cancellationToken: 'cancel-token' }),
    };

    const config = {
      getOrThrow: jest.fn().mockReturnValue({ API_DASHBOARD_URL: 'https://dash.test' }),
    } as unknown as ConfigService;

    service = new AppointmentNotificationsService(
      mailService as unknown as MailService,
      calendarMembers as unknown as CalendarMembersService,
      meetingLinks as unknown as MeetingLinkService,
      eventDataBuilder as unknown as AppointmentEventDataBuilder,
      new AppointmentUrlsService(config),
    );
  });

  it('sends the pending created email with token links and a tentative ICS', async () => {
    const appointment = buildAppointment();

    await service.notify(PluginEventType.APPOINTMENT_CREATED, appointment, {
      actor: { type: 'system' },
      appointmentStatus: AppointmentStatus.PENDING,
      notify: true,
    });

    expect(meetingLinks.getOnlineMeetingUrl).not.toHaveBeenCalled();
    const [attendee, emailData, confirmationUrl, cancellationUrl, ics] =
      mailService.sendAppointmentCreatedEmail.mock.calls[0];
    expect(attendee).toEqual(expect.objectContaining({ email: 'jane.smith@example.com' }));
    expect(emailData).toEqual(
      expect.objectContaining({ appointmentId: appointment.id, status: 'pending' }),
    );
    expect(confirmationUrl).toBe('https://dash.test/confirm/conf-token');
    expect(cancellationUrl).toBe('https://dash.test/cancel/cancel-token');
    expect(decodeIcs(ics)).toContain('STATUS:TENTATIVE');

    expect(mailService.sendAppointmentOwnerNotification).toHaveBeenCalledWith(
      owner,
      attendee,
      emailData,
      'created',
      'https://dash.test/organizations/acme/calendars/sales/appointments',
      undefined,
      undefined,
      ics,
      expect.objectContaining({ organizationId: appointment.calendar.organization.id }),
    );
  });

  it('includes the meeting link and no confirmation link for a confirmed booking', async () => {
    await service.sendCreated(buildAppointment(), AppointmentStatus.CONFIRMED);

    const [, emailData, confirmationUrl] = mailService.sendAppointmentCreatedEmail.mock.calls[0];
    expect(confirmationUrl).toBeUndefined();
    expect(emailData).toEqual(
      expect.objectContaining({ status: 'confirmed', onlineMeetingUrl: 'https://teams.test/m' }),
    );
  });

  it('hands the all-day interval to the email and writes VALUE=DATE lines in the ICS', async () => {
    const appointment = buildAppointment({
      start: new Date('2030-06-17T00:00:00+02:00'),
      end: new Date('2030-06-20T00:00:00+02:00'),
      timeKind: AppointmentTimeKind.ALL_DAY,
      startDate: '2030-06-17',
      endDate: '2030-06-20',
    });

    await service.sendCreated(appointment, AppointmentStatus.CONFIRMED);

    const [, emailData, , , attachment] = mailService.sendAppointmentCreatedEmail.mock.calls[0];
    expect(emailData.allDay).toEqual({ startDate: '2030-06-17', endDate: '2030-06-20' });
    const ics = decodeIcs(attachment);
    expect(ics).toContain('DTSTART;VALUE=DATE:20300617');
    expect(ics).toContain('DTEND;VALUE=DATE:20300620');
    expect(ics).not.toContain('TZID');
  });

  it('sends the confirmed email with the cancellation link', async () => {
    await service.notify(PluginEventType.APPOINTMENT_CONFIRMED, buildAppointment(), {
      actor: { type: 'token' },
      appointmentStatus: AppointmentStatus.CONFIRMED,
      notify: true,
    });

    const [, emailData, cancellationUrl] = mailService.sendAppointmentConfirmedEmail.mock.calls[0];
    expect(emailData.status).toBe('confirmed');
    expect(cancellationUrl).toBe('https://dash.test/cancel/cancel-token');
    expect(mailService.sendAppointmentOwnerNotification).toHaveBeenCalledWith(
      owner,
      expect.anything(),
      expect.anything(),
      'confirmed',
      expect.any(String),
      undefined,
      undefined,
      expect.anything(),
      expect.anything(),
    );
  });

  it('sends the cancelled email with the reason and tells owners who cancelled', async () => {
    await service.notify(PluginEventType.APPOINTMENT_CANCELLED, buildAppointment(), {
      actor: { type: 'token' },
      appointmentStatus: AppointmentStatus.CANCELLED,
      reason: 'Changed plans',
      cancelledBy: 'attendee',
      notify: true,
    });

    expect(eventDataBuilder.findActiveTokens).not.toHaveBeenCalled();
    const [, emailData, reason, attachment] =
      mailService.sendAppointmentCancelledEmail.mock.calls[0];
    expect(emailData.status).toBe('cancelled');
    expect(reason).toBe('Changed plans');
    expect(decodeIcs(attachment)).toContain('STATUS:CANCELLED');
    expect(mailService.sendAppointmentOwnerNotification).toHaveBeenCalledWith(
      owner,
      expect.anything(),
      expect.anything(),
      'cancelled',
      expect.any(String),
      'attendee',
      'Changed plans',
      expect.anything(),
      expect.anything(),
    );
  });

  it('skips the attendee email when there is no attendee address', async () => {
    await service.sendCreated(
      buildAppointment({ attendeeInfo: { firstName: 'Jane' } }),
      AppointmentStatus.CONFIRMED,
    );

    expect(mailService.sendAppointmentCreatedEmail).not.toHaveBeenCalled();
    expect(mailService.sendAppointmentOwnerNotification).toHaveBeenCalled();
  });

  it('keeps notifying owners when the attendee email fails', async () => {
    mailService.sendAppointmentCreatedEmail.mockRejectedValue(new Error('SMTP down'));

    await expect(
      service.sendCreated(buildAppointment(), AppointmentStatus.CONFIRMED),
    ).resolves.toBeUndefined();

    expect(mailService.sendAppointmentOwnerNotification).toHaveBeenCalled();
  });

  it('ignores event types without an email', async () => {
    await service.notify(PluginEventType.APPOINTMENT_UPDATED, buildAppointment(), {
      actor: { type: 'system' },
      appointmentStatus: AppointmentStatus.CONFIRMED,
      notify: true,
    });

    expect(mailService.sendAppointmentCreatedEmail).not.toHaveBeenCalled();
    expect(mailService.sendAppointmentOwnerNotification).not.toHaveBeenCalled();
  });

  describe('group bookings', () => {
    const withoutOrganization = (calendar: ReturnType<typeof createMockCalendar>) =>
      ({ ...calendar, organization: undefined }) as unknown as ReturnType<
        typeof createMockCalendar
      >;

    const buildGroupAppointment = (hostSyncConnected: boolean) => {
      const organization = createMockOrganization({ slug: 'acme' });
      const hostCalendar = createMockCalendar({
        organization,
        slug: 'sales',
        name: 'Zoe',
        timezone: 'Europe/Berlin',
      });
      const participantCalendar = withoutOrganization(
        createMockCalendar({ slug: 'support', name: 'Anna' }),
      );
      const secondCalendar = withoutOrganization(
        createMockCalendar({ slug: 'billing', name: 'Ben' }),
      );
      const host = buildAppointment({
        id: 'appointment-host',
        calendar: hostCalendar,
        groupRole: AppointmentGroupRole.HOST,
      });
      const members = [
        createMockAppointment({
          calendar: secondCalendar,
          groupRole: AppointmentGroupRole.PARTICIPANT,
        }),
        createMockAppointment({
          id: host.id,
          calendar: withoutOrganization(hostCalendar),
          groupRole: AppointmentGroupRole.HOST,
        }),
        createMockAppointment({
          calendar: participantCalendar,
          groupRole: AppointmentGroupRole.PARTICIPANT,
        }),
      ];
      host.group = {
        id: 'group-1',
        hostSyncConnected,
        groupBookingLink: null,
        appointments: members,
      } as unknown as AppointmentGroup;
      return { host, hostCalendar, participantCalendar, secondCalendar };
    };

    it('titles the emails after the group and notifies the owners of every member calendar', async () => {
      const { host, hostCalendar, participantCalendar, secondCalendar } =
        buildGroupAppointment(false);
      const anna = { email: 'anna@example.com', firstName: 'Anna', lastName: 'A' };
      calendarMembers.getCalendarOwners.mockImplementation((calendarId: string) =>
        Promise.resolve(
          calendarId === participantCalendar.id
            ? [anna, { ...owner, email: 'OWNER@example.com' }]
            : [owner],
        ),
      );

      await service.sendCreated(host, AppointmentStatus.CONFIRMED);

      const [, emailData, , , ics] = mailService.sendAppointmentCreatedEmail.mock.calls[0];
      expect(emailData.calendarName).toBe('Zoe, Anna und Ben');
      expect(decodeIcs(ics)).toContain('SUMMARY:Zoe\\, Anna und Ben');

      expect(calendarMembers.getCalendarOwners.mock.calls.map(([id]) => id)).toEqual([
        hostCalendar.id,
        participantCalendar.id,
        secondCalendar.id,
      ]);
      const notifications = mailService.sendAppointmentOwnerNotification.mock.calls;
      expect(notifications.map(([recipient, , , , url]) => [recipient.email, url])).toEqual([
        ['owner@example.com', 'https://dash.test/organizations/acme/calendars/sales/appointments'],
        ['anna@example.com', 'https://dash.test/organizations/acme/calendars/support/appointments'],
      ]);
      expect(notifications.every(([, , , , , , , attachment]) => attachment === ics)).toBe(true);
    });

    it('leaves the ICS out for participants when the host event already invites them', async () => {
      const { host } = buildGroupAppointment(true);
      calendarMembers.getCalendarOwners.mockImplementation((calendarId: string) =>
        Promise.resolve([{ ...owner, email: `${calendarId}@example.com` }]),
      );

      await service.sendCreated(host, AppointmentStatus.CONFIRMED);

      const attachments = mailService.sendAppointmentOwnerNotification.mock.calls.map(
        ([, , , , , , , attachment]) => attachment !== undefined,
      );
      expect(attachments).toEqual([true, false, false]);
    });
  });
});
