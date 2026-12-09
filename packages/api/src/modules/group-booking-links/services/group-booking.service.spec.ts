import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import {
  createMockCalendar,
  createMockOrganization,
  resetCalendarFactory,
  resetOrganizationFactory,
} from '../../../test/factories';
import {
  createMockCalendarForm,
  resetCalendarFormFactory,
} from '../../../test/factories/calendar-form.factory';
import { createMockForm } from '../../../test/factories/form.factory';
import {
  createMockFormSubmission,
  resetFormSubmissionFactory,
} from '../../../test/factories/form-submission.factory';
import {
  createMockGroupBookingLink,
  createMockGroupBookingLinkParticipant,
  resetGroupBookingLinkFactory,
  TIMED_FORM_SCHEMA,
} from '../../../test/factories/group-booking-link.factory';
import { AppointmentsService } from '../../appointments/appointments.service';
import { AppointmentStatus } from '../../appointments/enums/appointment-status.enum';
import { CalendarAvailabilityService } from '../../calendar-availability/calendar-availability.service';
import { FormSubmissionsService } from '../../forms/form-submissions.service';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { GroupBookingLinksService } from '../group-booking-links.service';
import { GroupAvailabilityService } from './group-availability.service';
import { GroupBookingService } from './group-booking.service';

describe('GroupBookingService', () => {
  let service: GroupBookingService;
  let linksService: { findActiveByToken: jest.Mock };
  let groupAvailabilityService: { allowedDurations: jest.Mock };
  let availabilityService: { isMultiDaySpan: jest.Mock };
  let formSubmissionsService: {
    create: jest.Mock;
    extractReservedFields: jest.Mock;
    validateRequiredFields: jest.Mock;
  };
  let appointmentsService: { createGroupFromSubmission: jest.Mock };
  let pluginInvoker: { hasConnectedCalendarSync: jest.Mock };

  const start = new Date('2027-03-01T09:00:00.000Z');
  const end = new Date('2027-03-01T09:30:00.000Z');

  const buildLink = () => {
    const organization = createMockOrganization();
    const hostCalendar = createMockCalendar({
      organization,
      timezone: 'Europe/Berlin',
      bufferBeforeMin: 0,
      allowCancellation: true,
    });
    const hostCalendarForm = createMockCalendarForm({
      calendar: hostCalendar,
      form: createMockForm({ schema: TIMED_FORM_SCHEMA }),
      confirmationRequired: true,
      bufferBeforeMin: 15,
    });
    const participantCalendar = createMockCalendar({ organization, bufferBeforeMin: 5 });
    return createMockGroupBookingLink({
      id: 'link-1',
      organization,
      hostCalendarForm,
      participants: [createMockGroupBookingLinkParticipant(participantCalendar, 0)],
    });
  };

  const submitDto = (overrides: Record<string, unknown> = {}) => ({
    data: {
      email: 'jane@example.com',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      ...overrides,
    },
    metadata: { bookingInstanceId: 'instance-1', locale: 'de' },
  });

  beforeEach(async () => {
    resetCalendarFactory();
    resetOrganizationFactory();
    resetCalendarFormFactory();
    resetFormSubmissionFactory();
    resetGroupBookingLinkFactory();

    linksService = { findActiveByToken: jest.fn() };
    groupAvailabilityService = { allowedDurations: jest.fn().mockReturnValue([15, 30, 60]) };
    availabilityService = { isMultiDaySpan: jest.fn().mockReturnValue(false) };
    formSubmissionsService = {
      create: jest.fn(),
      extractReservedFields: jest.fn((data: Record<string, unknown>) => ({
        email: data.email,
        startTime: data.startTime,
        endTime: data.endTime,
      })),
      validateRequiredFields: jest.fn(),
    };
    appointmentsService = { createGroupFromSubmission: jest.fn() };
    pluginInvoker = { hasConnectedCalendarSync: jest.fn().mockResolvedValue(true) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupBookingService,
        { provide: GroupBookingLinksService, useValue: linksService },
        { provide: GroupAvailabilityService, useValue: groupAvailabilityService },
        { provide: CalendarAvailabilityService, useValue: availabilityService },
        { provide: FormSubmissionsService, useValue: formSubmissionsService },
        { provide: AppointmentsService, useValue: appointmentsService },
        { provide: PluginInvokerService, useValue: pluginInvoker },
      ],
    }).compile();

    service = module.get(GroupBookingService);
  });

  it('books the group with host form policy and plain participant policies', async () => {
    const link = buildLink();
    const submission = createMockFormSubmission({ id: 'submission-1' });
    linksService.findActiveByToken.mockResolvedValue(link);
    formSubmissionsService.create.mockResolvedValue(submission);
    appointmentsService.createGroupFromSubmission.mockResolvedValue({
      appointment: { id: 'appointment-host', status: AppointmentStatus.PENDING },
      groupId: 'group-1',
      message: 'Booking submitted. Awaiting confirmation.',
      confirmationToken: 'confirm-token',
      cancellationToken: 'cancel-token',
    });

    const result = await service.book('token-1', submitDto(), {
      ip: '203.0.113.7',
      userAgent: 'jest',
    });

    expect(linksService.findActiveByToken).toHaveBeenCalledWith('token-1');
    expect(formSubmissionsService.create).toHaveBeenCalledWith(link.hostCalendarForm.id, {
      data: expect.objectContaining({ email: 'jane@example.com' }),
      metadata: {
        bookingInstanceId: 'instance-1',
        locale: 'de',
        ip: '203.0.113.7',
        userAgent: 'jest',
        groupBookingLinkId: 'link-1',
      },
    });
    expect(pluginInvoker.hasConnectedCalendarSync).toHaveBeenCalledWith(
      link.organization.id,
      link.hostCalendarForm.calendar.id,
    );

    const input = appointmentsService.createGroupFromSubmission.mock.calls[0][0];
    expect(input).toEqual(
      expect.objectContaining({
        groupBookingLinkId: 'link-1',
        confirmationRequired: true,
        submission,
        start,
        end,
        hostSyncConnected: true,
        bookingInstanceId: 'instance-1',
      }),
    );
    expect(input.host.calendar).toBe(link.hostCalendarForm.calendar);
    expect(input.host.policy.bufferBeforeMin).toBe(15);
    expect(input.participants).toHaveLength(1);
    expect(input.participants[0].calendar).toBe(link.participants[0].calendar);
    expect(input.participants[0].policy.bufferBeforeMin).toBe(5);

    expect(result).toEqual({
      submissionId: 'submission-1',
      appointmentId: 'appointment-host',
      groupId: 'group-1',
      status: AppointmentStatus.PENDING,
      message: 'Booking submitted. Awaiting confirmation.',
      confirmationToken: 'confirm-token',
      cancellationToken: 'cancel-token',
    });
  });

  it('reports a confirmed status when the host appointment is confirmed', async () => {
    linksService.findActiveByToken.mockResolvedValue(buildLink());
    formSubmissionsService.create.mockResolvedValue(createMockFormSubmission());
    pluginInvoker.hasConnectedCalendarSync.mockResolvedValue(false);
    appointmentsService.createGroupFromSubmission.mockResolvedValue({
      appointment: { id: 'appointment-host', status: AppointmentStatus.CONFIRMED },
      groupId: 'group-1',
      message: 'Booking confirmed.',
      cancellationToken: 'cancel-token',
    });

    const result = await service.book('token-1', submitDto(), {});

    expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    expect(appointmentsService.createGroupFromSubmission).toHaveBeenCalledWith(
      expect.objectContaining({ hostSyncConnected: false }),
    );
  });

  it('propagates a missing link without creating a submission', async () => {
    linksService.findActiveByToken.mockRejectedValue(new NotFoundException());

    await expect(service.book('missing', submitDto(), {})).rejects.toThrow(NotFoundException);
    expect(formSubmissionsService.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing start time', { startTime: undefined }],
    ['an invalid end time', { endTime: 'not-a-date' }],
    ['an end before the start', { endTime: new Date(start.getTime() - 60_000).toISOString() }],
  ])('rejects %s', async (_label, overrides) => {
    linksService.findActiveByToken.mockResolvedValue(buildLink());

    await expect(service.book('token-1', submitDto(overrides), {})).rejects.toThrow(
      'Invalid appointment time range',
    );
    expect(formSubmissionsService.create).not.toHaveBeenCalled();
  });

  it('rejects slots spanning several days in the host timezone', async () => {
    const link = buildLink();
    linksService.findActiveByToken.mockResolvedValue(link);
    availabilityService.isMultiDaySpan.mockReturnValue(true);

    await expect(service.book('token-1', submitDto(), {})).rejects.toThrow(
      'Group bookings must start and end on the same day',
    );
    expect(availabilityService.isMultiDaySpan).toHaveBeenCalledWith(start, end, 'Europe/Berlin');
    expect(formSubmissionsService.create).not.toHaveBeenCalled();
  });

  it('rejects durations the host form does not offer', async () => {
    linksService.findActiveByToken.mockResolvedValue(buildLink());
    groupAvailabilityService.allowedDurations.mockReturnValue([15, 60]);

    await expect(service.book('token-1', submitDto(), {})).rejects.toThrow(BadRequestException);
    await expect(service.book('token-1', submitDto(), {})).rejects.toThrow(
      'Appointment duration must be one of: 15, 60',
    );
    expect(formSubmissionsService.create).not.toHaveBeenCalled();
  });

  it('surfaces required field validation errors before creating a submission', async () => {
    linksService.findActiveByToken.mockResolvedValue(buildLink());
    formSubmissionsService.validateRequiredFields.mockImplementation(() => {
      throw new BadRequestException('Email is required');
    });

    await expect(service.book('token-1', submitDto(), {})).rejects.toThrow('Email is required');
    expect(formSubmissionsService.create).not.toHaveBeenCalled();
  });
});
