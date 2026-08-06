import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { CalendarMembersService } from '../calendars/calendar-members.service';
import { MeetingLinkService } from '../plugins/infrastructure/services/meeting-link.service';
import { PluginInvokerService } from '../plugins/infrastructure/services/plugin-invoker.service';
import { MailService } from '../mail/mail.service';
import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { Appointment } from './entities/appointment.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentsService } from './appointments.service';

const mockPaginate = paginate as jest.Mock;

describe('AppointmentsService', () => {
  let service: AppointmentsService;
  let appointmentRepository: MockRepository<Appointment>;
  let confirmationTokenRepository: MockRepository<AppointmentConfirmationToken>;
  let cancellationTokenRepository: MockRepository<AppointmentCancellationToken>;
  let submissionRepository: MockRepository<FormSubmission>;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockPluginInvoker: jest.Mocked<PluginInvokerService>;
  let mockMeetingLinkService: jest.Mocked<MeetingLinkService>;
  let mockAvailabilityService: jest.Mocked<CalendarAvailabilityService>;
  let mockMailService: jest.Mocked<MailService>;
  let mockCalendarMembersService: jest.Mocked<CalendarMembersService>;
  let mockConfigService: jest.Mocked<ConfigService>;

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

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue({
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          create: jest.fn(),
          save: jest.fn(),
          findOne: jest.fn(),
        },
      }),
      transaction: jest.fn(),
    } as unknown as jest.Mocked<DataSource>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockPluginInvoker = {
      emit: jest.fn(),
      handleEventAndWait: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<PluginInvokerService>;

    mockMeetingLinkService = {
      getOnlineMeetingUrl: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<MeetingLinkService>;

    mockAvailabilityService = {
      isSlotAvailable: jest.fn().mockResolvedValue({ available: true }),
      isSpanAvailable: jest.fn().mockResolvedValue({ available: true }),
      isMultiDaySpan: jest.fn().mockReturnValue(false),
      isFullDaySpan: jest.fn().mockResolvedValue(false),
    } as unknown as jest.Mocked<CalendarAvailabilityService>;

    mockMailService = {
      sendAppointmentCreatedEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentConfirmedEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentCancelledEmail: jest.fn().mockResolvedValue(undefined),
      sendAppointmentOwnerNotification: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MailService>;

    mockCalendarMembersService = {
      getCalendarOwners: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<CalendarMembersService>;

    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({ API_DASHBOARD_URL: 'http://localhost:5173' }),
    } as unknown as jest.Mocked<ConfigService>;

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
        { provide: getRepositoryToken(BookingInstance), useValue: createMockRepository() },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: mockAuditService },
        { provide: PluginInvokerService, useValue: mockPluginInvoker },
        { provide: MeetingLinkService, useValue: mockMeetingLinkService },
        { provide: CalendarAvailabilityService, useValue: mockAvailabilityService },
        { provide: MailService, useValue: mockMailService },
        { provide: CalendarMembersService, useValue: mockCalendarMembersService },
        { provide: ConfigService, useValue: mockConfigService },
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
    it('should confirm a pending appointment, emit event, and log audit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const userId = 'user-123';

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      appointmentRepository.save!.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
        confirmedAt: expect.any(Date),
      });
      cancellationTokenRepository.findOne!.mockResolvedValue(null);

      const result = await service.confirm(mockAppointment.id, userId);

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
      expect(appointmentRepository.save).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: 'appointment.confirmed',
          resourceType: 'appointment',
          resourceId: mockAppointment.id,
        }),
      );
      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.confirmed',
        expect.objectContaining({
          organizationId: mockOrg.id,
          calendarId: mockCalendar.id,
        }),
      );
    });

    it('should throw BadRequestException when appointment is already confirmed', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createConfirmedAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Appointment is already confirmed',
      );
    });

    it('should throw BadRequestException when appointment is cancelled', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createCancelledAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.confirm(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Cannot confirm a cancelled appointment',
      );
    });
  });

  describe('cancel', () => {
    it('should cancel appointment with reason, emit event, and log audit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const userId = 'user-123';
      const reason = 'No longer needed';

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      appointmentRepository.save!.mockResolvedValue({
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
        cancelledAt: expect.any(Date),
        cancellationReason: reason,
      });

      const result = await service.cancel(mockAppointment.id, userId, reason);

      expect(result.status).toBe(AppointmentStatus.CANCELLED);
      expect(appointmentRepository.save).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: 'appointment.cancelled',
          resourceType: 'appointment',
          resourceId: mockAppointment.id,
          metadata: { reason },
        }),
      );
      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.cancelled',
        expect.objectContaining({
          organizationId: mockOrg.id,
          calendarId: mockCalendar.id,
        }),
      );
    });

    it('should throw BadRequestException when appointment is already cancelled', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createCancelledAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);

      await expect(service.cancel(mockAppointment.id, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.cancel(mockAppointment.id, 'user-123')).rejects.toThrow(
        'Appointment is already cancelled',
      );
    });

    it('should store cancellation reason when provided', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createConfirmedAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const reason = 'Schedule conflict';

      appointmentRepository.findOne!.mockResolvedValue(mockAppointment);
      appointmentRepository.save!.mockImplementation((entity: any) => Promise.resolve(entity));

      await service.cancel(mockAppointment.id, 'user-123', reason);

      const savedAppointment = appointmentRepository.save!.mock.calls[0][0] as Appointment;
      expect(savedAppointment.cancellationReason).toBe(reason);
      expect(savedAppointment.status).toBe(AppointmentStatus.CANCELLED);
      expect(savedAppointment.cancelledAt).toBeInstanceOf(Date);
    });
  });

  describe('confirmByToken', () => {
    it('should confirm appointment via token, mark token used, and log audit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      const mockToken = {
        id: 'token-1',
        token: 'valid-token',
        isUsed: false,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        usedAt: null,
        appointment: mockAppointment,
        createdAt: new Date(),
      };

      const updatedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
        confirmedAt: expect.any(Date),
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce(mockToken)
            .mockResolvedValueOnce(mockToken)
            .mockResolvedValueOnce(mockAppointment)
            .mockResolvedValueOnce(null),
          save: jest
            .fn()
            .mockResolvedValueOnce(updatedAppointment)
            .mockResolvedValueOnce(mockToken),
        };
        return cb(mockManager);
      });

      const result = await service.confirmByToken('valid-token');

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.confirmed',
          resourceType: 'appointment',
          resourceId: mockAppointment.id,
          metadata: { via: 'token' },
        }),
      );
      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.confirmed',
        expect.objectContaining({
          organizationId: mockOrg.id,
          calendarId: mockCalendar.id,
        }),
      );
    });

    it('should throw NotFoundException for invalid token', async () => {
      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest.fn().mockResolvedValueOnce(null),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.confirmByToken('invalid-token')).rejects.toThrow(NotFoundException);
      await expect(service.confirmByToken('invalid-token')).rejects.toThrow(
        'Invalid confirmation token',
      );
    });

    it('should throw BadRequestException for used token', async () => {
      const usedToken = {
        id: 'token-1',
        token: 'used-token',
        isUsed: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        usedAt: new Date(),
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest.fn().mockResolvedValueOnce(usedToken),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.confirmByToken('used-token')).rejects.toThrow(BadRequestException);
      await expect(service.confirmByToken('used-token')).rejects.toThrow(
        'Token has already been used',
      );
    });

    it('should throw BadRequestException for expired token', async () => {
      const expiredToken = {
        id: 'token-1',
        token: 'expired-token',
        isUsed: false,
        expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        usedAt: null,
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest.fn().mockResolvedValueOnce(expiredToken),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.confirmByToken('expired-token')).rejects.toThrow(BadRequestException);
      await expect(service.confirmByToken('expired-token')).rejects.toThrow(
        'Confirmation token has expired',
      );
    });

    it('should throw BadRequestException when appointment is not pending', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const confirmedAppointment = createConfirmedAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      const validToken = {
        id: 'token-1',
        token: 'valid-token',
        isUsed: false,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        usedAt: null,
        appointment: confirmedAppointment,
        createdAt: new Date(),
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce(validToken)
            .mockResolvedValueOnce(validToken)
            .mockResolvedValueOnce(confirmedAppointment),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.confirmByToken('valid-token')).rejects.toThrow(BadRequestException);
      await expect(service.confirmByToken('valid-token')).rejects.toThrow(
        'Cannot confirm appointment with status: confirmed',
      );
    });
  });

  describe('cancelByToken', () => {
    it('should cancel appointment via token and mark token used', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });

      const mockToken = {
        id: 'cancel-token-1',
        token: 'valid-cancel-token',
        isUsed: false,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usedAt: null,
        reason: null,
        appointment: mockAppointment,
        createdAt: new Date(),
      };

      const updatedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
        cancelledAt: expect.any(Date),
        cancellationReason: 'Changed plans',
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce(mockToken)
            .mockResolvedValueOnce(mockToken)
            .mockResolvedValueOnce(mockAppointment),
          save: jest
            .fn()
            .mockResolvedValueOnce(updatedAppointment)
            .mockResolvedValueOnce(mockToken),
        };
        return cb(mockManager);
      });

      await service.cancelByToken('valid-cancel-token', 'Changed plans');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.cancelled',
          resourceType: 'appointment',
          resourceId: mockAppointment.id,
          metadata: { via: 'token', reason: 'Changed plans' },
        }),
      );
      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.cancelled',
        expect.objectContaining({
          organizationId: mockOrg.id,
          calendarId: mockCalendar.id,
        }),
      );
    });

    it('should throw NotFoundException for invalid token', async () => {
      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest.fn().mockResolvedValueOnce(null),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.cancelByToken('invalid-token')).rejects.toThrow(NotFoundException);
      await expect(service.cancelByToken('invalid-token')).rejects.toThrow(
        'Invalid cancellation token',
      );
    });

    it('should throw BadRequestException for used token', async () => {
      const usedToken = {
        id: 'cancel-token-1',
        token: 'used-cancel-token',
        isUsed: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usedAt: new Date(),
        reason: 'Already used',
      };

      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest.fn().mockResolvedValueOnce(usedToken),
          save: jest.fn(),
        };
        return cb(mockManager);
      });

      await expect(service.cancelByToken('used-cancel-token')).rejects.toThrow(BadRequestException);
      await expect(service.cancelByToken('used-cancel-token')).rejects.toThrow(
        'Token has already been used',
      );
    });

    const buildCancelToken = (appointment: Appointment) => ({
      id: 'cancel-token-1',
      token: 'valid-cancel-token',
      isUsed: false,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      usedAt: null,
      reason: null,
      appointment,
      createdAt: new Date(),
    });

    const mockCancelTransaction = (appointment: Appointment) => {
      const save = jest.fn().mockResolvedValue(appointment);
      const token = buildCancelToken(appointment);
      mockDataSource.transaction.mockImplementation((cb: any) => {
        const mockManager = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce(token)
            .mockResolvedValueOnce(token)
            .mockResolvedValueOnce(appointment),
          save,
        };
        return cb(mockManager);
      });
      return { save };
    };

    it('throws ForbiddenException when the policy disallows cancellation', async () => {
      const mockCalendar = createMockCalendar({ allowCancellation: false });
      const mockAppointment = createPendingAppointment({
        calendar: mockCalendar,
        formSubmission: null,
      });
      const { save } = mockCancelTransaction(mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(ForbiddenException);
      expect(save).not.toHaveBeenCalled();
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
      const { save } = mockCancelTransaction(mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(ForbiddenException);
      expect(save).not.toHaveBeenCalled();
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
      const { save } = mockCancelTransaction(mockAppointment);

      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.cancelByToken('valid-cancel-token')).rejects.toThrow(
        'Cancellation window has closed',
      );
      expect(save).not.toHaveBeenCalled();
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
      const { save } = mockCancelTransaction(mockAppointment);

      await service.cancelByToken('valid-cancel-token', 'Changed plans');

      expect(save).toHaveBeenCalledWith(
        Appointment,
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
        ],
      });
    });
  });

  describe('createFromSubmission', () => {
    const setupCreateFromSubmission = (overrides?: {
      confirmationRequired?: boolean;
      extractedFields?: Record<string, any>;
      calendarAllowCancellation?: boolean;
    }) => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({
        organization: mockOrg,
        timezone: 'Europe/Berlin',
        allowCancellation: overrides?.calendarAllowCancellation ?? true,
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
        attendeeInfo: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          phone: '+49123456789',
        },
      });

      const mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          create: jest.fn().mockReturnValue(savedAppointment),
          save: jest
            .fn()
            .mockResolvedValueOnce(savedAppointment)
            .mockResolvedValueOnce(mockSubmission)
            .mockResolvedValueOnce({
              id: 'conf-token-id',
              token: 'generated-confirmation-token',
              appointment: { id: savedAppointment.id },
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            })
            .mockResolvedValueOnce({
              id: 'cancel-token-id',
              token: 'generated-cancellation-token',
              appointment: { id: savedAppointment.id },
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            }),
          findOne: jest.fn(),
        },
      };

      (mockDataSource.createQueryRunner as jest.Mock).mockReturnValue(mockQueryRunner);

      return {
        mockOrg,
        mockCalendar,
        mockCalendarForm,
        mockSubmission,
        savedAppointment,
        mockQueryRunner,
        startTime,
        endTime,
      };
    };

    it('should create appointment from submission as pending when confirmation required', async () => {
      const { mockCalendarForm, mockSubmission, savedAppointment, mockQueryRunner } =
        setupCreateFromSubmission({ confirmationRequired: true });

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(result.appointment).toBeDefined();
      expect(result.appointment!.status).toBe(AppointmentStatus.PENDING);
      expect(result.message).toBe('Booking submitted. Awaiting confirmation.');
      expect(result.confirmationToken).toBeDefined();
      expect(result.cancellationToken).toBeDefined();

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(mockQueryRunner.manager.save).toHaveBeenCalled();

      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.created',
        expect.objectContaining({
          organizationId: mockCalendarForm.calendar.organization.id,
          calendarId: mockCalendarForm.calendar.id,
        }),
      );

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'appointment.created',
          resourceType: 'appointment',
          resourceId: savedAppointment.id,
        }),
      );
    });

    it('should create appointment as confirmed when confirmation not required', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupCreateFromSubmission({
        confirmationRequired: false,
      });

      mockQueryRunner.manager.save = jest
        .fn()
        .mockResolvedValueOnce({
          ...createMockAppointment({
            calendar: mockCalendarForm.calendar,
            status: AppointmentStatus.CONFIRMED,
            confirmedAt: new Date(),
          }),
        })
        .mockResolvedValueOnce(mockSubmission)
        .mockResolvedValueOnce({
          id: 'cancel-token-id',
          token: 'generated-cancellation-token',
          appointment: { id: 'appointment-1' },
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(result.message).toBe('Booking confirmed.');
      expect(result.confirmationToken).toBeUndefined();
      expect(result.cancellationToken).toBeDefined();
    });

    it('should throw BadRequestException when slot is not available', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isSlotAvailable.mockResolvedValue({
        available: false,
        reason: 'existing_appointment',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ConflictException,
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('should throw ServiceUnavailableException when the external calendar cannot be checked', async () => {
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

    it('should throw ServiceUnavailableException when the all-day span check cannot reach the external calendar', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isMultiDaySpan.mockReturnValue(true);
      mockAvailabilityService.isSpanAvailable.mockResolvedValue({ available: true });
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockRejectedValue(
        new Error('graph down'),
      );

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ServiceUnavailableException,
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('should extract start/end from submission extractedFields', async () => {
      const startTime = '2025-06-15T10:00:00.000Z';
      const endTime = '2025-06-15T11:00:00.000Z';

      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupCreateFromSubmission({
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
        expect.objectContaining({
          start: new Date(startTime),
          end: new Date(endTime),
        }),
      );

      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        Appointment,
        expect.objectContaining({
          start: new Date(startTime),
          end: new Date(endTime),
        }),
      );
    });

    it('should validate multi-day spans via isSpanAvailable', async () => {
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
        expect.objectContaining({
          start: new Date(startTime),
          end: new Date(endTime),
        }),
      );
      expect(mockAvailabilityService.isSlotAvailable).not.toHaveBeenCalled();
    });

    it('should validate single-day intervals via isSlotAvailable', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockAvailabilityService.isSlotAvailable).toHaveBeenCalled();
      expect(mockAvailabilityService.isSpanAvailable).not.toHaveBeenCalled();
    });

    it('should reject an unavailable span with the mapped exception', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockAvailabilityService.isMultiDaySpan.mockReturnValue(true);
      mockAvailabilityService.isSpanAvailable.mockResolvedValue({
        available: false,
        reason: 'existing_appointment',
      });

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        ConflictException,
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('should generate confirmation and cancellation tokens', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupCreateFromSubmission({
        confirmationRequired: true,
      });

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const saveCallArgs = mockQueryRunner.manager.save.mock.calls;

      expect(saveCallArgs.length).toBe(4);

      expect(saveCallArgs[2][0]).toBe(AppointmentConfirmationToken);

      expect(saveCallArgs[3][0]).toBe(AppointmentCancellationToken);

      expect(result.confirmationToken).toBe('generated-confirmation-token');
      expect(result.cancellationToken).toBe('generated-cancellation-token');
    });

    it('should send attendee and owner notification emails', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockCalendarMembersService.getCalendarOwners.mockResolvedValue([
        { email: 'owner@example.com', firstName: 'Owner', lastName: 'User' } as any,
      ]);

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(mockMailService.sendAppointmentCreatedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'jane.smith@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
        }),
        expect.objectContaining({
          calendarName: mockCalendarForm.calendar.name,
          status: 'pending',
        }),
        expect.any(String),
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          organizationId: expect.any(String),
          formId: expect.any(String),
        }),
      );

      expect(mockMailService.sendAppointmentOwnerNotification).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'owner@example.com' }),
        expect.objectContaining({ email: 'jane.smith@example.com' }),
        expect.any(Object),
        'created',
        expect.any(String),
        undefined,
        undefined,
        expect.any(Object),
        expect.objectContaining({
          organizationId: expect.any(String),
          formId: expect.any(String),
        }),
      );
    });

    it('should update submission status to COMPLETED', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupCreateFromSubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const saveCallArgs = mockQueryRunner.manager.save.mock.calls;
      expect(saveCallArgs[1][0]).toBe(FormSubmission);
      expect(mockSubmission.status).toBe(SubmissionStatus.COMPLETED);
    });

    it('should dispatch appointment.created event', async () => {
      const { mockCalendarForm, mockSubmission, savedAppointment } = setupCreateFromSubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(mockPluginInvoker.emit).toHaveBeenCalledWith(
        'appointment.created',
        expect.objectContaining({
          organizationId: mockCalendarForm.calendar.organization.id,
          calendarId: mockCalendarForm.calendar.id,
          data: expect.objectContaining({
            appointment: savedAppointment,
            calendar: mockCalendarForm.calendar,
            formSubmission: expect.objectContaining({
              id: mockSubmission.id,
              data: mockSubmission.data,
            }),
            urls: expect.objectContaining({
              confirmationUrl: expect.stringContaining('/confirm/'),
              cancellationUrl: expect.stringContaining('/cancel/'),
              dashboardUrl: expect.stringContaining(
                `/organizations/${mockCalendarForm.calendar.organization.slug}/calendars/${mockCalendarForm.calendar.slug}/appointments`,
              ),
            }),
          }),
          actor: { type: 'system' },
        }),
      );
    });

    it('should handle mail failure gracefully', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission();

      mockMailService.sendAppointmentCreatedEmail.mockRejectedValue(
        new Error('SMTP connection failed'),
      );

      const result = await service.createFromSubmission(mockCalendarForm, mockSubmission);

      expect(result.appointment).toBeDefined();
      expect(result.message).toBe('Booking submitted. Awaiting confirmation.');

      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    it('should throw BadRequestException when extractedFields missing start/end time', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });
      const mockCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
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
        BadRequestException,
      );

      await expect(service.createFromSubmission(mockCalendarForm, mockSubmission)).rejects.toThrow(
        'Submission missing required start/end time fields',
      );

      expect(submissionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: SubmissionStatus.FAILED }),
      );
    });

    it('includes a cancellationUrl in the created event when cancellation is allowed', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        confirmationRequired: true,
        calendarAllowCancellation: true,
      });

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const emitCall = mockPluginInvoker.emit.mock.calls.find(
        (call) => String(call[0]) === 'appointment.created',
      );
      expect(emitCall).toBeDefined();
      const urls = (emitCall![1] as { data: { urls: { cancellationUrl?: string } } }).data.urls;
      expect(urls.cancellationUrl).toContain('/cancel/generated-cancellation-token');
    });

    it('omits the cancellationUrl from the created event when cancellation is not allowed', async () => {
      const { mockCalendarForm, mockSubmission } = setupCreateFromSubmission({
        confirmationRequired: true,
        calendarAllowCancellation: false,
      });

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const emitCall = mockPluginInvoker.emit.mock.calls.find(
        (call) => String(call[0]) === 'appointment.created',
      );
      expect(emitCall).toBeDefined();
      const urls = (emitCall![1] as { data: { urls: { cancellationUrl?: string } } }).data.urls;
      expect(urls.cancellationUrl).toBeUndefined();
    });
  });

  describe('all-day appointments', () => {
    const setupAllDaySubmission = () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({
        organization: mockOrg,
        timezone: 'Europe/Berlin',
        allowCancellation: true,
      });
      const mockCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
        confirmationRequired: false,
      });

      const startTime = '2030-06-17T00:00:00+02:00';
      const endTime = '2030-06-20T00:00:00+02:00';

      const mockSubmission = createMockFormSubmission({
        calendarForm: mockCalendarForm,
        extractedFields: {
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
        timeKind: AppointmentTimeKind.ALL_DAY,
        startDate: '2030-06-17',
        endDate: '2030-06-20',
        status: AppointmentStatus.CONFIRMED,
        attendeeInfo: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          phone: '+49123456789',
        },
      });

      const mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          create: jest.fn().mockReturnValue(savedAppointment),
          save: jest
            .fn()
            .mockResolvedValueOnce(savedAppointment)
            .mockResolvedValueOnce(mockSubmission)
            .mockResolvedValueOnce({
              id: 'cancel-token-id',
              token: 'generated-cancellation-token',
              appointment: { id: savedAppointment.id },
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            }),
          findOne: jest.fn(),
        },
      };

      (mockDataSource.createQueryRunner as jest.Mock).mockReturnValue(mockQueryRunner);
      (mockAvailabilityService.isMultiDaySpan as jest.Mock).mockReturnValue(true);
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockResolvedValue(true);

      return { mockCalendarForm, mockSubmission, savedAppointment, mockQueryRunner };
    };

    it('persists the all-day discriminator with an exclusive end date', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = mockQueryRunner.manager.create.mock.calls[0][1];
      expect(created.timeKind).toBe(AppointmentTimeKind.ALL_DAY);
      expect(created.startDate).toBe('2030-06-17');
      expect(created.endDate).toBe('2030-06-20');
    });

    it('keeps start and end instants populated for all-day appointments', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = mockQueryRunner.manager.create.mock.calls[0][1];
      expect(created.start).toBeInstanceOf(Date);
      expect(created.end).toBeInstanceOf(Date);
    });

    it('writes the timed shape when the span is not a full day', async () => {
      const { mockCalendarForm, mockSubmission, mockQueryRunner } = setupAllDaySubmission();
      (mockAvailabilityService.isFullDaySpan as jest.Mock).mockResolvedValue(false);

      await service.createFromSubmission(mockCalendarForm, mockSubmission);

      const created = mockQueryRunner.manager.create.mock.calls[0][1];
      expect(created.timeKind).toBe(AppointmentTimeKind.TIMED);
      expect(created.startDate).toBeNull();
      expect(created.endDate).toBeNull();
    });

    it('hands the all-day interval to the attendee email', async () => {
      const { mockCalendarForm, mockSubmission } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(mockMailService.sendAppointmentCreatedEmail).toHaveBeenCalled();
      const emailData = (mockMailService.sendAppointmentCreatedEmail as jest.Mock).mock.calls[0][1];
      expect(emailData.allDay).toEqual({ startDate: '2030-06-17', endDate: '2030-06-20' });
    });

    it('attaches an ICS with VALUE=DATE lines for all-day appointments', async () => {
      const { mockCalendarForm, mockSubmission } = setupAllDaySubmission();

      await service.createFromSubmission(mockCalendarForm, mockSubmission);
      await new Promise((resolve) => setTimeout(resolve, 50));

      const attachment = (mockMailService.sendAppointmentCreatedEmail as jest.Mock).mock
        .calls[0][4];
      expect(attachment).toBeDefined();
      const ics = Buffer.from(attachment.content, 'base64').toString('utf8');

      expect(ics).toContain('DTSTART;VALUE=DATE:20300617');
      expect(ics).toContain('DTEND;VALUE=DATE:20300620');
      expect(ics).not.toContain('TZID');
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
});
