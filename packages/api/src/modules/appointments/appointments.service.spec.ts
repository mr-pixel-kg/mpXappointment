import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

import { paginate } from 'nestjs-typeorm-paginate';
import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockAppointment,
  createPendingAppointment,
  createConfirmedAppointment,
  createCancelledAppointment,
  resetAppointmentFactory,
  createMockCalendar,
  resetCalendarFactory,
  createMockOrganization,
  resetOrganizationFactory,
} from '../../test/factories';
import {
  createMockCalendarForm,
  resetCalendarFormFactory,
} from '../../test/factories/calendar-form.factory';
import {
  createMockFormSubmission,
  resetFormSubmissionFactory,
} from '../../test/factories/form-submission.factory';
import { AppointmentStatus } from './enums/appointment-status.enum';
import { AppointmentTimeKind } from './enums/appointment-time-kind.enum';
import { SubmissionStatus } from '../forms/enums/submission-status.enum';
import { AuditService } from '../audit/audit.service';
import { CalendarAvailabilityService } from '../calendar-availability/calendar-availability.service';
import { PluginEventType } from '../plugins/constants/plugin.constants';
import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { Appointment } from './entities/appointment.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentsService } from './appointments.service';
import { AppointmentGroup } from './entities/appointment-group.entity';
import { AppointmentGroupRole } from './enums/appointment-group-role.enum';
import { GroupBookingLink } from '../group-booking-links/entities/group-booking-link.entity';
import { resolveSchedulingPolicy } from '../calendars/utils/resolve-scheduling-policy';
import { APPOINTMENT_EVENT_RELATIONS } from './services/appointment-event-data.builder';
import { AppointmentOutboxService } from './services/appointment-outbox.service';
import { BookingLockService } from './services/booking-lock.service';

const mockPaginate = paginate as jest.Mock;

interface MockManager {
  findOne: jest.Mock;
  save: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  increment: jest.Mock;
  createQueryBuilder: jest.Mock;
}

const createMockManager = (): MockManager => ({
  findOne: jest.fn(),
  save: jest.fn().mockImplementation((_entity: unknown, value: unknown) => Promise.resolve(value)),
  create: jest.fn().mockImplementation((_entity: unknown, value: object) => ({ ...value })),
  update: jest.fn().mockResolvedValue(undefined),
  increment: jest.fn().mockResolvedValue(undefined),
  createQueryBuilder: jest.fn(),
});

describe('AppointmentsService', () => {
  let service: AppointmentsService;
  let appointmentRepository: MockRepository<Appointment>;
  let confirmationTokenRepository: MockRepository<AppointmentConfirmationToken>;
  let cancellationTokenRepository: MockRepository<AppointmentCancellationToken>;
  let submissionRepository: MockRepository<FormSubmission>;
  let bookingInstanceRepository: MockRepository<BookingInstance>;
  let manager: MockManager;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockAvailabilityService: jest.Mocked<CalendarAvailabilityService>;
  let mockBookingLock: jest.Mocked<BookingLockService>;
  let mockOutboxService: jest.Mocked<AppointmentOutboxService>;

  beforeEach(async () => {
    resetAppointmentFactory();
    resetCalendarFactory();
    resetOrganizationFactory();
    resetCalendarFormFactory();
    resetFormSubmissionFactory();

    appointmentRepository = createMockRepository<Appointment>();
    confirmationTokenRepository = createMockRepository<AppointmentConfirmationToken>();
    cancellationTokenRepository = createMockRepository<AppointmentCancellationToken>();
    submissionRepository = createMockRepository<FormSubmission>();
    bookingInstanceRepository = createMockRepository<BookingInstance>();

    manager = createMockManager();
    mockDataSource = {
      transaction: jest.fn().mockImplementation((cb: (m: MockManager) => unknown) => cb(manager)),
    } as unknown as jest.Mocked<DataSource>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockAvailabilityService = {
      isSlotAvailable: jest.fn().mockResolvedValue({ available: true }),
      isSpanAvailable: jest.fn().mockResolvedValue({ available: true }),
      isMultiDaySpan: jest.fn().mockReturnValue(false),
      isFullDaySpan: jest.fn().mockResolvedValue(false),
      checkInternalConflict: jest.fn().mockResolvedValue({ available: true }),
    } as unknown as jest.Mocked<CalendarAvailabilityService>;

    mockBookingLock = {
      lockCalendars: jest.fn().mockResolvedValue(undefined),
    };

    mockOutboxService = {
      record: jest
        .fn()
        .mockImplementation(
          (_manager: unknown, appointmentId: string, eventType: string, payload: unknown) =>
            Promise.resolve({ id: `outbox-${appointmentId}`, appointmentId, eventType, payload }),
        ),
      dispatch: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<AppointmentOutboxService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: getRepositoryToken(Appointment), useValue: appointmentRepository },
        {
          provide: getRepositoryToken(AppointmentConfirmationToken),
          useValue: confirmationTokenRepository,
        },
        {
          provide: getRepositoryToken(AppointmentCancellationToken),
          useValue: cancellationTokenRepository,
        },
        { provide: getRepositoryToken(FormSubmission), useValue: submissionRepository },
        { provide: getRepositoryToken(BookingInstance), useValue: bookingInstanceRepository },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: mockAuditService },
        { provide: CalendarAvailabilityService, useValue: mockAvailabilityService },
        { provide: BookingLockService, useValue: mockBookingLock },
        { provide: AppointmentOutboxService, useValue: mockOutboxService },
      ],
    }).compile();

    service = module.get<AppointmentsService>(AppointmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkConflicts', () => {
    it('should return true when conflicts exist', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      mockQueryBuilder.getCount!.mockResolvedValue(2);
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.checkConflicts(
        'calendar-1',
        new Date('2025-01-01T10:00:00Z'),
        new Date('2025-01-01T11:00:00Z'),
      );

      expect(result).toBe(true);
      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
      expect(mockQueryBuilder.getCount).toHaveBeenCalled();
    });

    it('should return false when no conflicts exist', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      mockQueryBuilder.getCount!.mockResolvedValue(0);
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.checkConflicts(
        'calendar-1',
        new Date('2025-01-01T10:00:00Z'),
        new Date('2025-01-01T11:00:00Z'),
      );

      expect(result).toBe(false);
    });

    it('should exclude specified appointment by excludeId', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      mockQueryBuilder.getCount!.mockResolvedValue(0);
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      await service.checkConflicts(
        'calendar-1',
        new Date('2025-01-01T10:00:00Z'),
        new Date('2025-01-01T11:00:00Z'),
        'exclude-appointment-id',
      );

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.id != :excludeId', {
        excludeId: 'exclude-appointment-id',
      });
    });
  });

  describe('findById', () => {
    it('should return appointment with relations', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createMockAppointment({ calendar: mockCalendar });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      const result = await service.findById(mockAppointment.id);

      expect(result).toEqual(mockAppointment);
      expect(appointmentRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockAppointment.id },
        relations: [
          'calendar',
          'calendar.organization',
          'formSubmission',
          'formSubmission.calendarForm',
          'formSubmission.calendarForm.form',
          'bookingInstance',
          'group',
          'group.groupBookingLink',
          'group.appointments',
          'group.appointments.calendar',
        ],
      });
    });

    it('should throw NotFoundException when appointment not found', async () => {
      appointmentRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent-id')).rejects.toThrow(NotFoundException);
      await expect(service.findById('nonexistent-id')).rejects.toThrow('Appointment not found');
    });
  });

  describe('confirm', () => {
    it('confirms a pending appointment, records the outbox row and dispatches it after commit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const userId = 'user-123';

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({ ...mockAppointment });

      const result = await service.confirm(mockAppointment.id, userId);

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
      expect(manager.findOne).toHaveBeenCalledWith(Appointment, {
        where: { id: mockAppointment.id },
        lock: { mode: 'pessimistic_write' },
      });
      expect(manager.update).toHaveBeenCalledWith(Appointment, mockAppointment.id, {
        status: AppointmentStatus.CONFIRMED,
        confirmedAt: expect.any(Date),
      });
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        mockAppointment.id,
        PluginEventType.APPOINTMENT_CONFIRMED,
        {
          actor: { type: 'user', userId },
          appointmentStatus: AppointmentStatus.CONFIRMED,
          notify: true,
        },
      );
      expect(mockOutboxService.dispatch).toHaveBeenCalledWith([
        expect.objectContaining({ appointmentId: mockAppointment.id }),
      ]);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: 'appointment.confirmed',
          resourceType: 'appointment',
          resourceId: mockAppointment.id,
        }),
      );
    });

    it('validates against the locked row rather than the pre-read snapshot', async () => {
      const mockAppointment = createPendingAppointment({ formSubmission: null });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      });

      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Appointment is already confirmed',
      );
      expect(manager.update).not.toHaveBeenCalled();
      expect(mockOutboxService.record).not.toHaveBeenCalled();
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when appointment is already confirmed', async () => {
      const mockAppointment = createConfirmedAppointment({ formSubmission: null });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({ ...mockAppointment });

      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException when appointment is cancelled', async () => {
      const mockAppointment = createCancelledAppointment({ formSubmission: null });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({ ...mockAppointment });

      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Cannot confirm a cancelled appointment',
      );
    });
  });

  describe('cancel', () => {
    it('cancels with a reason, records an admin cancellation and dispatches it', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const userId = 'user-123';
      const reason = 'No longer needed';

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({ ...mockAppointment });

      const result = await service.cancel(mockAppointment.id, userId, reason);

      expect(result.status).toBe(AppointmentStatus.CANCELLED);
      expect(result.cancellationReason).toBe(reason);
      expect(manager.update).toHaveBeenCalledWith(Appointment, mockAppointment.id, {
        status: AppointmentStatus.CANCELLED,
        cancelledAt: expect.any(Date),
        cancellationReason: reason,
      });
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        mockAppointment.id,
        PluginEventType.APPOINTMENT_CANCELLED,
        {
          actor: { type: 'user', userId },
          appointmentStatus: AppointmentStatus.CANCELLED,
          reason,
          cancelledBy: 'admin',
          notify: true,
        },
      );
      expect(mockOutboxService.dispatch).toHaveBeenCalledTimes(1);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: 'appointment.cancelled',
          resourceId: mockAppointment.id,
          metadata: { reason },
        }),
      );
    });

    it('stores a null reason when none is given', async () => {
      const mockAppointment = createConfirmedAppointment({ formSubmission: null });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({ ...mockAppointment });

      await service.cancel(mockAppointment.id, 'user-123');

      expect(manager.update).toHaveBeenCalledWith(
        Appointment,
        mockAppointment.id,
        expect.objectContaining({ cancellationReason: null }),
      );
    });

    it('throws BadRequestException when the locked row is already cancelled', async () => {
      const mockAppointment = createPendingAppointment({ formSubmission: null });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      manager.findOne.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
      });

      await expect(service.cancel(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Appointment is already cancelled',
      );
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
    });
  });

  const futureToken = (overrides: Record<string, unknown> = {}) => ({
    id: 'token-1',
    token: 'valid-token',
    isUsed: false,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    usedAt: null,
    reason: null,
    createdAt: new Date(),
    ...overrides,
  });

  const mockTokenFlow = (
    token: ReturnType<typeof futureToken>,
    appointment: Appointment,
    loaded: Appointment = appointment,
  ) => {
    manager.findOne
      .mockResolvedValueOnce(token)
      .mockResolvedValueOnce({ ...token, appointment: { id: appointment.id } })
      .mockResolvedValueOnce({ ...appointment, group: null })
      .mockResolvedValueOnce({ ...appointment })
      .mockResolvedValueOnce(loaded);
  };

  describe('confirmByToken', () => {
    it('confirms via token, marks the token used and dispatches after commit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const token = futureToken();
      mockTokenFlow(token, mockAppointment, {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      });

      const result = await service.confirmByToken('valid-token');

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
      expect(manager.findOne).toHaveBeenNthCalledWith(1, AppointmentConfirmationToken, {
        where: { token: 'valid-token' },
        lock: { mode: 'pessimistic_write' },
      });
      expect(manager.findOne).toHaveBeenNthCalledWith(5, Appointment, {
        where: { id: mockAppointment.id },
        relations: APPOINTMENT_EVENT_RELATIONS,
      });
      expect(manager.update).toHaveBeenCalledWith(Appointment, mockAppointment.id, {
        status: AppointmentStatus.CONFIRMED,
        confirmedAt: expect.any(Date),
      });
      expect(manager.save).toHaveBeenCalledWith(
        AppointmentConfirmationToken,
        expect.objectContaining({ isUsed: true, usedAt: expect.any(Date) }),
      );
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        mockAppointment.id,
        PluginEventType.APPOINTMENT_CONFIRMED,
        {
          actor: { type: 'token' },
          appointmentStatus: AppointmentStatus.CONFIRMED,
          notify: true,
        },
      );
      expect(mockOutboxService.dispatch).toHaveBeenCalledTimes(1);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.confirmed',
          resourceId: mockAppointment.id,
          metadata: { via: 'token' },
        }),
      );
    });

    it('throws NotFoundException for invalid token', async () => {
      manager.findOne.mockResolvedValue(null);

      await expect(service.confirmByToken('invalid-token')).rejects.toThrow(NotFoundException);
      await expect(service.confirmByToken('invalid-token')).rejects.toThrow(
        'Invalid confirmation token',
      );
    });

    it('throws BadRequestException for used token', async () => {
      manager.findOne.mockResolvedValue(futureToken({ isUsed: true, usedAt: new Date() }));

      await expect(service.confirmByToken('used-token')).rejects.toThrow(
        'Token has already been used',
      );
    });

    it('throws BadRequestException for expired token', async () => {
      manager.findOne.mockResolvedValue(
        futureToken({ expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000) }),
      );

      await expect(service.confirmByToken('expired-token')).rejects.toThrow(
        'Confirmation token has expired',
      );
    });

    it('throws BadRequestException when appointment is not pending and dispatches nothing', async () => {
      const confirmedAppointment = createConfirmedAppointment({ formSubmission: null });
      mockTokenFlow(futureToken(), confirmedAppointment);

      await expect(service.confirmByToken('valid-token')).rejects.toThrow(
        'Cannot confirm appointment with status: confirmed',
      );
      expect(manager.update).not.toHaveBeenCalled();
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
    });
  });

  describe('cancelByToken', () => {
    const cancelToken = () =>
      futureToken({
        id: 'cancel-token-1',
        token: 'valid-cancel-token',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

    it('cancels via token, marks the token used and records an attendee cancellation', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      mockTokenFlow(cancelToken(), mockAppointment);

      await service.cancelByToken('valid-cancel-token', 'Changed plans');

      expect(manager.findOne).toHaveBeenNthCalledWith(1, AppointmentCancellationToken, {
        where: { token: 'valid-cancel-token' },
        lock: { mode: 'pessimistic_write' },
      });
      expect(manager.update).toHaveBeenCalledWith(Appointment, mockAppointment.id, {
        status: AppointmentStatus.CANCELLED,
        cancelledAt: expect.any(Date),
        cancellationReason: 'Changed plans',
      });
      expect(manager.save).toHaveBeenCalledWith(
        AppointmentCancellationToken,
        expect.objectContaining({ isUsed: true, reason: 'Changed plans' }),
      );
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        mockAppointment.id,
        PluginEventType.APPOINTMENT_CANCELLED,
        {
          actor: { type: 'token' },
          appointmentStatus: AppointmentStatus.CANCELLED,
          reason: 'Changed plans',
          cancelledBy: 'attendee',
          notify: true,
        },
      );
      expect(mockOutboxService.dispatch).toHaveBeenCalledTimes(1);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.cancelled',
          resourceId: mockAppointment.id,
          metadata: { via: 'token', reason: 'Changed plans' },
        }),
      );
    });

    it('throws NotFoundException for invalid token', async () => {
      manager.findOne.mockResolvedValue(null);

      await expect(service.cancelByToken('invalid-token')).rejects.toThrow(
        'Invalid cancellation token',
      );
    });

    it('throws BadRequestException for used token', async () => {
      manager.findOne.mockResolvedValue(futureToken({ isUsed: true, usedAt: new Date() }));

      await expect(service.cancelByToken('used-cancel-token')).rejects.toThrow(
        'Token has already been used',
      );
    });

    it('throws BadRequestException when the appointment is already cancelled', async () => {
      const mockAppointment = createCancelledAppointment({ formSubmission: null });
      mockTokenFlow(cancelToken(), mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(
        'Appointment is already cancelled',
      );
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when the policy disallows cancellation', async () => {
      const mockCalendar = createMockCalendar({ allowCancellation: false });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      mockTokenFlow(cancelToken(), mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(ForbiddenException);
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('lets a per-form override disallow cancellation even when the calendar allows it', async () => {
      const mockCalendar = createMockCalendar({ allowCancellation: true });
      const mockCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
        allowCancellation: false,
      });
      const mockSubmission = createMockFormSubmission({ calendarForm: mockCalendarForm });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: mockSubmission,
      });
      mockTokenFlow(cancelToken(), mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(ForbiddenException);
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when within the cancellation cutoff window', async () => {
      const mockCalendar = createMockCalendar({
        allowCancellation: true,
        cancellationCutoffMin: 120,
      });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
        start: new Date(Date.now() + 60 * 60 * 1000),
      });
      mockTokenFlow(cancelToken(), mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(
        'Cancellation window has closed',
      );
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('cancels successfully when the start is beyond the cancellation cutoff', async () => {
      const mockCalendar = createMockCalendar({
        allowCancellation: true,
        cancellationCutoffMin: 120,
      });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
        start: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });
      mockTokenFlow(cancelToken(), mockAppointment);

      await service.cancelByToken('valid-cancel-token', 'Changed plans');

      expect(manager.update).toHaveBeenCalledWith(
        Appointment,
        mockAppointment.id,
        expect.objectContaining({ status: AppointmentStatus.CANCELLED }),
      );
    });
  });

  describe('getByConfirmationToken', () => {
    it('should return appointment for valid confirmation token', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      const tokenRecord = {
        id: 'token-1',
        token: 'conf-token',
        appointment: mockAppointment,
      };

      confirmationTokenRepository.findOne!.mockResolvedValue(tokenRecord);
      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      const result = await service.getByConfirmationToken('conf-token');

      expect(result).toEqual(mockAppointment);
      expect(confirmationTokenRepository.findOne).toHaveBeenCalledWith({
        where: { token: 'conf-token' },
        relations: ['appointment', 'appointment.calendar'],
      });
      expect(appointmentRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockAppointment.id },
        relations: [
          'calendar',
          'calendar.organization',
          'formSubmission',
          'formSubmission.calendarForm',
          'formSubmission.calendarForm.form',
          'bookingInstance',
          'group',
          'group.groupBookingLink',
          'group.appointments',
          'group.appointments.calendar',
        ],
      });
    });

    it('should throw NotFoundException for invalid confirmation token', async () => {
      confirmationTokenRepository.findOne!.mockResolvedValue(null);

      await expect(service.getByConfirmationToken('invalid-token')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getByConfirmationToken('invalid-token')).rejects.toThrow(
        'Invalid confirmation token',
      );
    });
  });

  describe('getByCancellationToken', () => {
    it('should return appointment for valid cancellation token', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      const tokenRecord = {
        id: 'cancel-token-1',
        token: 'cancel-token',
        appointment: mockAppointment,
      };

      cancellationTokenRepository.findOne!.mockResolvedValue(tokenRecord);
      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      const result = await service.getByCancellationToken('cancel-token');

      expect(result).toEqual(mockAppointment);
      expect(cancellationTokenRepository.findOne).toHaveBeenCalledWith({
        where: { token: 'cancel-token' },
        relations: ['appointment', 'appointment.calendar'],
      });
      expect(appointmentRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockAppointment.id },
        relations: [
          'calendar',
          'calendar.organization',
          'formSubmission',
          'formSubmission.calendarForm',
          'formSubmission.calendarForm.form',
          'bookingInstance',
          'group',
          'group.groupBookingLink',
          'group.appointments',
          'group.appointments.calendar',
        ],
      });
    });
  });

  describe('createFromSubmission', () => {
    const setupCreateFromSubmission = (overrides?: {
      confirmationRequired?: boolean;
      extractedFields?: Record<string, any>;
    }) => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({
        organization: mockOrg,
        timezone: 'Europe/Berlin',
        allowCancellation: true,
      });
      const mockCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
        confirmationRequired: overrides?.confirmationRequired ?? true,
      });

      const startTime = new Date(Date.now() + 86400000).toISOString();
      const endTime = new Date(Date.now() + 90000000).toISOString();

      const mockSubmission = createMockFormSubmission({
        calendarForm: mockCalendarForm,
        extractedFields: overrides?.extractedFields ?? {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          phone: '+49123456789',
          startTime,
          endTime,
        },
      });

      const savedAppointment = createMockAppointment({
        calendar: mockCalendar,
        formSubmission: mockSubmission,
        start: new Date(startTime),
        end: new Date(endTime),
        status:
          overrides?.confirmationRequired !== false
            ? AppointmentStatus.PENDING
            : AppointmentStatus.CONFIRMED,
      });

      manager.create.mockImplementation((entity: unknown, value: object) =>
        entity === Appointment ? savedAppointment : { ...value },
      );
      manager.save.mockImplementation((entity: unknown, value: object) => {
        if (entity === AppointmentConfirmationToken) {
          return Promise.resolve({ ...value, token: 'generated-confirmation-token' });
        }
        if (entity === AppointmentCancellationToken) {
          return Promise.resolve({ ...value, token: 'generated-cancellation-token' });
        }
        return Promise.resolve(value);
      });

      return { mockCalendar, mockCalendarForm, mockSubmission, savedAppointment };
    };

    it('creates a pending appointment, records the outbox row and dispatches after commit', async () => {
      const { mockCalendarForm, mockSubmission, savedAppointment } = setupCreateFromSubmission({
        confirmationRequired: true,
      });

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(result.appointment).toBe(savedAppointment);
      expect(result.message).toBe('Booking submitted. Awaiting confirmation.');
      expect(result.confirmationToken).toBe('generated-confirmation-token');
      expect(result.cancellationToken).toBe('generated-cancellation-token');
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        savedAppointment.id,
        PluginEventType.APPOINTMENT_CREATED,
        {
          actor: { type: 'system' },
          appointmentStatus: AppointmentStatus.PENDING,
          notify: true,
        },
      );
      expect(mockOutboxService.dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ appointmentId: savedAppointment.id }),
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.created',
          resourceType: 'appointment',
          resourceId: savedAppointment.id,
        }),
      );
    });

    it('creates a confirmed appointment without a confirmation token when none is required', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        confirmationRequired: false,
      });

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(result.message).toBe('Booking confirmed.');
      expect(result.confirmationToken).toBeUndefined();
      expect(result.cancellationToken).toBe('generated-cancellation-token');
      expect(manager.create).toHaveBeenCalledWith(
        Appointment,
        expect.objectContaining({
          status: AppointmentStatus.CONFIRMED,
          confirmedAt: expect.any(Date),
        }),
      );
      expect(manager.save).not.toHaveBeenCalledWith(
        AppointmentConfirmationToken,
        expect.anything(),
      );
      expect(mockOutboxService.record).toHaveBeenCalledWith(
        manager,
        expect.any(String),
        PluginEventType.APPOINTMENT_CREATED,
        expect.objectContaining({ appointmentStatus: AppointmentStatus.CONFIRMED }),
      );
    });

    it('locks the calendar and re-checks internal conflicts before inserting', async () => {
      const { mockCalendar, mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockBookingLock.lockCalendars).toHaveBeenCalledWith(manager, [mockCalendar.id]);
      expect(mockAvailabilityService.checkInternalConflict).toHaveBeenCalledWith(
        manager,
        mockCalendar.id,
        expect.any(Date),
        expect.any(Date),
        expect.objectContaining({ allowCancellation: true }),
      );

      const lockOrder = mockBookingLock.lockCalendars.mock.invocationCallOrder[0];
      const checkOrder = (mockAvailabilityService.checkInternalConflict as jest.Mock).mock
        .invocationCallOrder[0];
      const firstSaveOrder = manager.save.mock.invocationCallOrder[0];
      expect(lockOrder).toBeLessThan(checkOrder);
      expect(checkOrder).toBeLessThan(firstSaveOrder);
    });

    it('rejects with a conflict when the locked re-check finds an overlapping appointment', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();
      (mockAvailabilityService.checkInternalConflict as jest.Mock).mockResolvedValue({
        available: false,
        reason: 'existing_appointment',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ConflictException,
      );

      expect(manager.save).not.toHaveBeenCalled();
      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('marks the submission failed and rethrows when the transaction fails', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();
      manager.save.mockRejectedValueOnce(new Error('db down'));

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        'db down',
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
      expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the pre-check finds the slot taken', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isSlotAvailable.mockResolvedValue({
        available: false,
        reason: 'existing_appointment',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ConflictException,
      );

      expect(mockDataSource.transaction).not.toHaveBeenCalled();
      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('throws ServiceUnavailableException when the external calendar cannot be checked', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isSlotAvailable.mockResolvedValue({
        available: false,
        reason: 'external_check_failed',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ServiceUnavailableException,
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('throws ServiceUnavailableException when the all-day span check cannot reach the external calendar', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isMultiDaySpan.mockReturnValue(true);
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockRejectedValue(
        new Error('graph down'),
      );

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ServiceUnavailableException,
      );

      expect(mockDataSource.transaction).not.toHaveBeenCalled();
      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('extracts start/end from submission extractedFields', async () => {
      const startTime = '2025-06-15T10:00:00.000Z';
      const endTime = '2025-06-15T11:00:00.000Z';

      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        extractedFields: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          startTime,
          endTime,
        },
      });

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockAvailabilityService.isSlotAvailable).toHaveBeenCalledWith(
        expect.objectContaining({ start: new Date(startTime), end: new Date(endTime) }),
      );
      expect(manager.create).toHaveBeenCalledWith(
        Appointment,
        expect.objectContaining({
          start: new Date(startTime),
          end: new Date(endTime),
          attendeeInfo: expect.objectContaining({ email: 'jane.smith@example.com' }),
        }),
      );
    });

    it('validates multi-day spans via isSpanAvailable', async () => {
      const startTime = '2030-06-10T07:00:00.000Z';
      const endTime = '2030-06-14T15:00:00.000Z';

      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        extractedFields: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          startTime,
          endTime,
        },
      });

      mockAvailabilityService.isMultiDaySpan.mockReturnValue(true);

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockAvailabilityService.isMultiDaySpan).toHaveBeenCalledWith(
        new Date(startTime),
        new Date(endTime),
        mockCalendarForm.calendar.timezone,
      );
      expect(mockAvailabilityService.isSpanAvailable).toHaveBeenCalledWith(
        expect.objectContaining({ start: new Date(startTime), end: new Date(endTime) }),
      );
      expect(mockAvailabilityService.isSlotAvailable).not.toHaveBeenCalled();
    });

    it('validates single-day intervals via isSlotAvailable', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockAvailabilityService.isSlotAvailable).toHaveBeenCalled();
      expect(mockAvailabilityService.isSpanAvailable).not.toHaveBeenCalled();
    });

    it('rejects an unavailable span with the mapped exception', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isMultiDaySpan.mockReturnValue(true);
      mockAvailabilityService.isSpanAvailable.mockResolvedValue({
        available: false,
        reason: 'existing_appointment',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ConflictException,
      );
    });

    it('saves both tokens and completes the submission inside the transaction', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        confirmationRequired: true,
      });

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const savedEntities = manager.save.mock.calls.map((call) => call[0]);
      expect(savedEntities).toEqual([
        Appointment,
        FormSubmission,
        AppointmentConfirmationToken,
        AppointmentCancellationToken,
      ]);
      expect(mockSubmission.status).toBe(SubmissionStatus.COMPLETED);
    });

    it('links the booking instance when one is found', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();
      const instance = { id: 'bi-1', instanceId: 'instance-1' } as BookingInstance;
      bookingInstanceRepository.findOne!.mockResolvedValue(instance);

      const result = await service.createFromSubmission(
        mockCalendarForm,
        mockSubmission,
        'instance-1',
      );

      expect(manager.create).toHaveBeenCalledWith(
        Appointment,
        expect.objectContaining({ bookingInstance: instance }),
      );
      expect(result.appointment!.bookingInstance).toBe(instance);
    });

    it('throws BadRequestException when extractedFields miss start/end time', async () => {
      const mockCalendarForm = createMockCalendarForm({
        calendar: createMockCalendar({ organization: createMockOrganization() }),
        confirmationRequired: true,
      });
      const mockSubmission = createMockFormSubmission({
        calendarForm: mockCalendarForm,
        extractedFields: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
        },
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        'Submission missing required start/end time fields',
      );

      expect(mockDataSource.transaction).not.toHaveBeenCalled();
      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });
  });

  describe('all-day appointments', () => {
    const setupAllDaySubmission = () => {
      const mockCalendar = createMockCalendar({
        organization: createMockOrganization(),
        timezone: 'Europe/Berlin',
        allowCancellation: true,
      });
      const mockCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
        confirmationRequired: false,
      });

      const mockSubmission = createMockFormSubmission({
        calendarForm: mockCalendarForm,
        extractedFields: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          startTime: '2030-06-17T00:00:00+02:00',
          endTime: '2030-06-20T00:00:00+02:00',
        },
      });

      manager.save.mockImplementation((_entity: unknown, value: object) =>
        Promise.resolve({ id: 'saved-id', token: 'generated-token', ...value }),
      );
      (mockAvailabilityService.isMultiDaySpan as jest.Mock).mockReturnValue(true);
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockResolvedValue(true);

      return { mockCalendarForm, mockSubmission };
    };

    const createdAppointmentFields = () =>
      manager.create.mock.calls.find((call) => call[0] === Appointment)![1];

    it('persists the all-day discriminator with an exclusive end date', async () => {
      const { mockCalendarForm, mockSubmission } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = createdAppointmentFields();
      expect(created.timeKind).toBe(AppointmentTimeKind.ALL_DAY);
      expect(created.startDate).toBe('2030-06-17');
      expect(created.endDate).toBe('2030-06-20');
    });

    it('keeps start and end instants populated for all-day appointments', async () => {
      const { mockCalendarForm, mockSubmission } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = createdAppointmentFields();
      expect(created.start).toBeInstanceOf(Date);
      expect(created.end).toBeInstanceOf(Date);
    });

    it('writes the timed shape when the span is not a full day', async () => {
      const { mockCalendarForm, mockSubmission } = setupAllDaySubmission();
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockResolvedValue(false);

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = createdAppointmentFields();
      expect(created.timeKind).toBe(AppointmentTimeKind.TIMED);
      expect(created.startDate).toBeNull();
      expect(created.endDate).toBeNull();
    });
  });

  describe('findByCalendarPaginated', () => {
    it('should return paginated results with default params', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const paginatedResult = {
        items: [createMockAppointment(), createMockAppointment()],
        meta: {
          itemCount: 2,
          totalItems: 10,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      };
      mockPaginate.mockResolvedValue(paginatedResult);

      const result = await service.findByCalendarPaginated('calendar-1', {});

      expect(result.items).toHaveLength(2);
      expect(result.meta.totalItems).toBe(10);
      expect(result.meta.itemsPerPage).toBe(20);
      expect(result.meta.currentPage).toBe(1);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('appointment.calendarId = :calendarId', {
        calendarId: 'calendar-1',
      });
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'appointment.formSubmission',
        'submission',
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('appointment.start', 'ASC');
      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
    });

    it('should filter by status', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {
        status: AppointmentStatus.PENDING,
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.status = :status', {
        status: AppointmentStatus.PENDING,
      });
    });

    it('should filter by dateFrom (startDate)', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {
        startDate: '2025-01-01T00:00:00Z',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.end > :startDate', {
        startDate: new Date('2025-01-01T00:00:00Z'),
      });
    });

    it('should filter by dateTo (endDate)', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {
        endDate: '2025-12-31T23:59:59Z',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.start < :endDate', {
        endDate: new Date('2025-12-31T23:59:59Z'),
      });
    });

    it('should filter by both startDate and endDate range', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {
        startDate: '2025-01-01T00:00:00Z',
        endDate: '2025-12-31T23:59:59Z',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.start < :endDate', {
        endDate: new Date('2025-12-31T23:59:59Z'),
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.end > :startDate', {
        startDate: new Date('2025-01-01T00:00:00Z'),
      });
    });

    it('should sort ASC by start date', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {});

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('appointment.start', 'ASC');
    });

    it('should pass custom page and limit to paginate', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 50, itemsPerPage: 10, totalPages: 5, currentPage: 3 },
      });

      await service.findByCalendarPaginated('calendar-1', { page: 3, limit: 10 });

      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 3, limit: 10 });
    });

    it('should return empty results', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Appointment>();
      appointmentRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      mockPaginate.mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      const result = await service.findByCalendarPaginated('calendar-1', {});

      expect(result.items).toEqual([]);
      expect(result.meta.totalItems).toBe(0);
      expect(result.meta.itemCount).toBe(0);
      expect(result.meta.totalPages).toBe(0);
    });
  });

  describe('group bookings', () => {
    const lockQueryBuilder = (result: { one?: unknown; many?: unknown[] }) => ({
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(result.one ?? null),
      getMany: jest.fn().mockResolvedValue(result.many ?? []),
    });

    const mockGroupLocks = (members: Appointment[]) => {
      const groupQb = lockQueryBuilder({ one: { id: 'group-1' } });
      const membersQb = lockQueryBuilder({ many: members.map((member) => ({ ...member })) });
      manager.createQueryBuilder.mockImplementation((entity: unknown) =>
        entity === AppointmentGroup ? groupQb : membersQb,
      );
      return { groupQb, membersQb };
    };

    const groupMembers = (status: AppointmentStatus = AppointmentStatus.PENDING) => {
      const organization = createMockOrganization();
      const hostCalendar = createMockCalendar({ organization, allowCancellation: true });
      const participantCalendar = createMockCalendar({ organization });
      const group = { id: 'group-1' } as AppointmentGroup;
      const host = createMockAppointment({
        id: 'appointment-a',
        calendar: hostCalendar,
        status,
        group,
        groupRole: AppointmentGroupRole.HOST,
        formSubmission: null,
      });
      const participant = createMockAppointment({
        id: 'appointment-b',
        calendar: participantCalendar,
        status,
        group,
        groupRole: AppointmentGroupRole.PARTICIPANT,
        formSubmission: null,
      });
      return { host, participant, group };
    };

    describe('createGroupFromSubmission', () => {
      const setupGroup = (confirmationRequired = true) => {
        const organization = createMockOrganization();
        const hostCalendar = createMockCalendar({
          organization,
          timezone: 'Europe/Berlin',
          bufferBeforeMin: 10,
        });
        const participantCalendars = [
          createMockCalendar({ organization, timezone: 'America/New_York', bufferBeforeMin: 5 }),
          createMockCalendar({ organization, timezone: 'Europe/London' }),
        ];
        const hostCalendarForm = createMockCalendarForm({ calendar: hostCalendar });
        const start = new Date(Date.now() + 86_400_000);
        const end = new Date(start.getTime() + 30 * 60_000);
        const submission = createMockFormSubmission({
          calendarForm: hostCalendarForm,
          extractedFields: {
            firstName: 'Jane',
            email: 'jane@example.com',
            startTime: start.toISOString(),
            endTime: end.toISOString(),
          },
        });

        let appointmentCounter = 0;
        manager.create.mockImplementation((entity: unknown, value: object) => {
          if (entity === Appointment) {
            return { ...value, id: `group-appointment-${++appointmentCounter}` };
          }
          if (entity === AppointmentGroup) {
            return { ...value, id: 'group-1' };
          }
          return { ...value };
        });
        manager.save.mockImplementation((entity: unknown, value: object) => {
          if (entity === AppointmentConfirmationToken) {
            return Promise.resolve({ ...value, token: 'group-confirmation-token' });
          }
          if (entity === AppointmentCancellationToken) {
            return Promise.resolve({ ...value, token: 'group-cancellation-token' });
          }
          return Promise.resolve(value);
        });

        const input = {
          groupBookingLinkId: 'link-1',
          host: {
            calendar: hostCalendar,
            policy: resolveSchedulingPolicy(hostCalendar, hostCalendarForm),
          },
          participants: participantCalendars.map((calendar) => ({
            calendar,
            policy: resolveSchedulingPolicy(calendar, null),
          })),
          confirmationRequired,
          submission,
          start,
          end,
          hostSyncConnected: true,
        };

        return { input, hostCalendar, participantCalendars, submission, organization };
      };

      it('creates the group, one appointment per calendar and tokens for the host only', async () => {
        const { input, hostCalendar, participantCalendars, submission } = setupGroup();

        const result = await service.createGroupFromSubmission(input);

        expect(result.groupId).toBe('group-1');
        expect(result.appointment.id).toBe('group-appointment-1');
        expect(result.confirmationToken).toBe('group-confirmation-token');
        expect(result.cancellationToken).toBe('group-cancellation-token');

        expect(manager.create).toHaveBeenCalledWith(
          AppointmentGroup,
          expect.objectContaining({
            groupBookingLink: { id: 'link-1' },
            hostCalendar: { id: hostCalendar.id },
            hostSyncConnected: true,
          }),
        );
        const appointmentCreates = manager.create.mock.calls.filter(
          ([entity]) => entity === Appointment,
        );
        expect(appointmentCreates.map(([, value]) => [value.calendar.id, value.groupRole])).toEqual(
          [
            [hostCalendar.id, AppointmentGroupRole.HOST],
            [participantCalendars[0].id, AppointmentGroupRole.PARTICIPANT],
            [participantCalendars[1].id, AppointmentGroupRole.PARTICIPANT],
          ],
        );
        for (const [, value] of appointmentCreates) {
          expect(value).toEqual(
            expect.objectContaining({
              formSubmission: { id: submission.id },
              group: { id: 'group-1' },
              status: AppointmentStatus.PENDING,
            }),
          );
        }

        const tokenSaves = manager.save.mock.calls.filter(
          ([entity]) =>
            entity === AppointmentConfirmationToken || entity === AppointmentCancellationToken,
        );
        expect(tokenSaves).toHaveLength(2);
        for (const [, token] of tokenSaves) {
          expect(token.appointment).toEqual({ id: 'group-appointment-1' });
        }

        expect(manager.increment).toHaveBeenCalledWith(
          GroupBookingLink,
          { id: 'link-1' },
          'bookingCount',
          1,
        );
        expect(manager.update).toHaveBeenCalledWith(GroupBookingLink, 'link-1', {
          lastBookedAt: expect.any(Date),
        });
        expect(submission.status).toBe(SubmissionStatus.COMPLETED);
      });

      it('locks every calendar and re-checks each with its own policy before inserting', async () => {
        const { input, hostCalendar, participantCalendars } = setupGroup();

        await service.createGroupFromSubmission(input);

        expect(mockBookingLock.lockCalendars).toHaveBeenCalledWith(manager, [
          hostCalendar.id,
          participantCalendars[0].id,
          participantCalendars[1].id,
        ]);
        const checks = (mockAvailabilityService.checkInternalConflict as jest.Mock).mock.calls;
        expect(
          checks.map(([, calendarId, , , policy]) => [calendarId, policy.bufferBeforeMin]),
        ).toEqual([
          [hostCalendar.id, 10],
          [participantCalendars[0].id, 5],
          [participantCalendars[1].id, 0],
        ]);
        const lockOrder = mockBookingLock.lockCalendars.mock.invocationCallOrder[0];
        const lastCheckOrder = (mockAvailabilityService.checkInternalConflict as jest.Mock).mock
          .invocationCallOrder[2];
        expect(lockOrder).toBeLessThan(lastCheckOrder);
        expect(lastCheckOrder).toBeLessThan(manager.save.mock.invocationCallOrder[0]);
      });

      it('pre-checks every calendar in its own timezone', async () => {
        const { input, participantCalendars, organization } = setupGroup();

        await service.createGroupFromSubmission(input);

        expect(mockAvailabilityService.isSlotAvailable).toHaveBeenCalledTimes(3);
        expect(mockAvailabilityService.isSlotAvailable).toHaveBeenCalledWith(
          expect.objectContaining({
            calendarId: participantCalendars[0].id,
            organizationId: organization.id,
            timezone: 'America/New_York',
          }),
        );
      });

      it('records one outbox row per appointment and notifies only through the host', async () => {
        const { input } = setupGroup(false);

        await service.createGroupFromSubmission(input);

        expect(
          mockOutboxService.record.mock.calls.map(([, id, , payload]) => [id, payload.notify]),
        ).toEqual([
          ['group-appointment-1', true],
          ['group-appointment-2', false],
          ['group-appointment-3', false],
        ]);
        expect(mockOutboxService.record).toHaveBeenCalledWith(
          manager,
          'group-appointment-2',
          PluginEventType.APPOINTMENT_CREATED,
          expect.objectContaining({ appointmentStatus: AppointmentStatus.CONFIRMED }),
        );
        expect(mockOutboxService.dispatch).toHaveBeenCalledWith([
          expect.objectContaining({ appointmentId: 'group-appointment-1' }),
          expect.objectContaining({ appointmentId: 'group-appointment-2' }),
          expect.objectContaining({ appointmentId: 'group-appointment-3' }),
        ]);
        expect(mockAuditService.log).toHaveBeenCalledTimes(3);
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({
            eventType: 'appointment.created',
            metadata: expect.objectContaining({
              groupId: 'group-1',
              groupRole: AppointmentGroupRole.PARTICIPANT,
              groupBookingLinkId: 'link-1',
            }),
          }),
        );
      });

      it('answers a participant conflict with a generic conflict and never opens the transaction', async () => {
        const { input, submission } = setupGroup();
        mockAvailabilityService.isSlotAvailable
          .mockResolvedValueOnce({ available: true })
          .mockResolvedValueOnce({ available: false, reason: 'outside_schedule' });

        const attempt = service.createGroupFromSubmission(input);

        await expect(attempt).rejects.toThrow(ConflictException);
        await expect(attempt).rejects.toThrow('Selected time is no longer available');
        expect(mockDataSource.transaction).not.toHaveBeenCalled();
        expect(submissionRepository.save).toHaveBeenCalledWith(
          expect.objectContaining({ id: submission.id, status: SubmissionStatus.FAILED }),
        );
      });

      it('answers a failed participant external check with service unavailable', async () => {
        const { input } = setupGroup();
        mockAvailabilityService.isSlotAvailable
          .mockResolvedValueOnce({ available: true })
          .mockResolvedValueOnce({ available: true })
          .mockResolvedValueOnce({ available: false, reason: 'external_check_failed' });

        await expect(service.createGroupFromSubmission(input)).rejects.toThrow(
          ServiceUnavailableException,
        );
      });

      it('maps a host pre-check failure with the detailed reason', async () => {
        const { input } = setupGroup();
        mockAvailabilityService.isSlotAvailable.mockResolvedValueOnce({
          available: false,
          reason: 'existing_appointment',
        });

        await expect(service.createGroupFromSubmission(input)).rejects.toThrow(
          'Time slot is already booked',
        );
      });

      it('rolls back and marks the submission failed when a participant is booked inside the lock', async () => {
        const { input } = setupGroup();
        (mockAvailabilityService.checkInternalConflict as jest.Mock)
          .mockResolvedValueOnce({ available: true })
          .mockResolvedValueOnce({ available: false, reason: 'existing_appointment' });

        await expect(service.createGroupFromSubmission(input)).rejects.toThrow(
          'Selected time is no longer available',
        );
        expect(manager.save).not.toHaveBeenCalled();
        expect(manager.increment).not.toHaveBeenCalled();
        expect(submissionRepository.save).toHaveBeenCalledWith(
          expect.objectContaining({ status: SubmissionStatus.FAILED }),
        );
        expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
        expect(mockAuditService.log).not.toHaveBeenCalled();
      });
    });

    describe('confirm', () => {
      it('locks the group row before its appointments and confirms every pending member', async () => {
        const { host, participant, group } = groupMembers();
        appointmentRepository.findOne!.mockResolvedValue({
          ...host,
          group: { ...group, appointments: [{ ...host }, { ...participant }] },
        });
        manager.findOne.mockResolvedValue({ ...host });
        const { groupQb, membersQb } = mockGroupLocks([host, participant]);

        const result = await service.confirm(host.id, 'user-1');

        expect(groupQb.setLock).toHaveBeenCalledWith('pessimistic_write');
        expect(membersQb.setLock).toHaveBeenCalledWith('pessimistic_write');
        expect(membersQb.orderBy).toHaveBeenCalledWith('appointment.id', 'ASC');
        expect(groupQb.getOne.mock.invocationCallOrder[0]).toBeLessThan(
          membersQb.getMany.mock.invocationCallOrder[0],
        );
        expect(manager.update).toHaveBeenCalledWith(Appointment, host.id, {
          status: AppointmentStatus.CONFIRMED,
          confirmedAt: expect.any(Date),
        });
        expect(manager.update).toHaveBeenCalledWith(Appointment, participant.id, {
          status: AppointmentStatus.CONFIRMED,
          confirmedAt: expect.any(Date),
        });
        expect(
          mockOutboxService.record.mock.calls.map(([, id, , payload]) => [id, payload.notify]),
        ).toEqual([
          [host.id, true],
          [participant.id, false],
        ]);
        expect(mockOutboxService.dispatch).toHaveBeenCalledWith([
          expect.objectContaining({ appointmentId: host.id }),
          expect.objectContaining({ appointmentId: participant.id }),
        ]);
        expect(result.status).toBe(AppointmentStatus.CONFIRMED);
        expect(result.group?.appointments.map((member) => member.status)).toEqual([
          AppointmentStatus.CONFIRMED,
          AppointmentStatus.CONFIRMED,
        ]);
      });

      it('refuses to confirm from a participant appointment', async () => {
        const { host, participant } = groupMembers();
        appointmentRepository.findOne!.mockResolvedValue(participant);
        manager.findOne.mockResolvedValue({ ...participant });
        mockGroupLocks([host, participant]);

        await expect(service.confirm(participant.id, 'user-1')).rejects.toThrow(
          'Group bookings can only be confirmed from the host appointment',
        );
        expect(manager.update).not.toHaveBeenCalled();
        expect(mockOutboxService.dispatch).not.toHaveBeenCalled();
      });
    });

    describe('cancel', () => {
      it('cancels every active member from a participant and notifies through the host', async () => {
        const { host, participant } = groupMembers(AppointmentStatus.CONFIRMED);
        const alreadyCancelled = createMockAppointment({
          id: 'appointment-c',
          status: AppointmentStatus.CANCELLED,
          groupRole: AppointmentGroupRole.PARTICIPANT,
        });
        appointmentRepository.findOne!.mockResolvedValue(participant);
        manager.findOne.mockResolvedValue({ ...participant });
        mockGroupLocks([host, participant, alreadyCancelled]);

        await service.cancel(participant.id, 'user-1', 'Team offsite');

        expect(manager.update).toHaveBeenCalledTimes(2);
        expect(manager.update).not.toHaveBeenCalledWith(
          Appointment,
          alreadyCancelled.id,
          expect.anything(),
        );
        expect(
          mockOutboxService.record.mock.calls.map(([, id, , payload]) => [id, payload.notify]),
        ).toEqual([
          [host.id, true],
          [participant.id, false],
        ]);
        expect(mockOutboxService.record).toHaveBeenCalledWith(
          manager,
          participant.id,
          PluginEventType.APPOINTMENT_CANCELLED,
          expect.objectContaining({ cancelledBy: 'admin', reason: 'Team offsite' }),
        );
        expect(mockAuditService.log).toHaveBeenCalledTimes(2);
      });
    });

    describe('cancelByToken', () => {
      it('cancels the whole group with the host form policy', async () => {
        const { host, participant, group } = groupMembers(AppointmentStatus.CONFIRMED);
        manager.findOne
          .mockResolvedValueOnce(futureToken({ id: 'cancel-token-1' }))
          .mockResolvedValueOnce({ id: 'cancel-token-1', appointment: { id: host.id } })
          .mockResolvedValueOnce({ ...host, group })
          .mockResolvedValueOnce({ ...host });
        mockGroupLocks([host, participant]);

        await service.cancelByToken('valid-cancel-token', 'Changed plans');

        expect(manager.update).toHaveBeenCalledWith(Appointment, host.id, {
          status: AppointmentStatus.CANCELLED,
          cancelledAt: expect.any(Date),
          cancellationReason: 'Changed plans',
        });
        expect(manager.update).toHaveBeenCalledWith(Appointment, participant.id, {
          status: AppointmentStatus.CANCELLED,
          cancelledAt: expect.any(Date),
          cancellationReason: 'Changed plans',
        });
        expect(manager.save).toHaveBeenCalledWith(
          AppointmentCancellationToken,
          expect.objectContaining({ isUsed: true }),
        );
        expect(mockOutboxService.dispatch).toHaveBeenCalledWith([
          expect.objectContaining({ appointmentId: host.id }),
          expect.objectContaining({ appointmentId: participant.id }),
        ]);
      });
    });
  });
});
