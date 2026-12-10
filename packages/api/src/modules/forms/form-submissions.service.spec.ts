import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';

import {
  createMockRepository,
  createMockQueryBuilder,
  type MockRepository,
} from '../../test/mocks';
import { createMockCalendarForm, createMockFormSubmission } from '../../test/factories';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { FormSubmission } from './entities/form-submission.entity';
import { SubmissionStatus } from './enums/submission-status.enum';
import { SchemaValidationService } from './schema-validation/schema-validation.service';
import { FormSubmissionsService } from './form-submissions.service';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import {
  createMockSlugRedirectsService,
  type MockSlugRedirectsService,
} from '../../test/mocks/slug-redirects-service.mock';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

describe('FormSubmissionsService', () => {
  let mockSlugRedirectsService: MockSlugRedirectsService;
  let service: FormSubmissionsService;
  let submissionRepo: MockRepository<FormSubmission>;
  let calendarFormRepo: MockRepository<CalendarForm>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockSchemaValidationService: jest.Mocked<SchemaValidationService>;

  beforeEach(async () => {
    submissionRepo = createMockRepository<FormSubmission>();
    calendarFormRepo = createMockRepository<CalendarForm>();

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockSchemaValidationService = {
      validateSubmission: jest.fn().mockReturnValue({ isValid: true, errors: [] }),
    } as unknown as jest.Mocked<SchemaValidationService>;

    mockSlugRedirectsService = createMockSlugRedirectsService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormSubmissionsService,
        { provide: getRepositoryToken(FormSubmission), useValue: submissionRepo },
        { provide: getRepositoryToken(CalendarForm), useValue: calendarFormRepo },
        { provide: AuditService, useValue: mockAuditService },
        { provide: SlugRedirectsService, useValue: mockSlugRedirectsService },
        { provide: SchemaValidationService, useValue: mockSchemaValidationService },
      ],
    }).compile();

    service = module.get<FormSubmissionsService>(FormSubmissionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('extractReservedFields', () => {
    it('should extract all reserved fields from data', () => {
      const data = {
        start_time: '2025-01-01T10:00:00Z',
        end_time: '2025-01-01T11:00:00Z',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        appointment_type: 'consultation',
        notes: 'Some notes',
        location: 'Office',
        company: 'Acme',
        title: 'Mr.',
      };

      const result = service.extractReservedFields(data);

      expect(result).toEqual({
        startTime: '2025-01-01T10:00:00Z',
        endTime: '2025-01-01T11:00:00Z',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        appointmentType: 'consultation',
        notes: 'Some notes',
        location: 'Office',
        company: 'Acme',
        title: 'Mr.',
      });
    });

    it('should extract optional contact fields', () => {
      const data = {
        salutation: 'Ms',
        job_title: 'CTO',
        website: 'https://acme.test',
        street: 'Main Street 1',
        postal_code: '10115',
        city: 'Berlin',
        country: 'Germany',
      };

      const result = service.extractReservedFields(data);

      expect(result).toEqual({
        salutation: 'Ms',
        jobTitle: 'CTO',
        website: 'https://acme.test',
        street: 'Main Street 1',
        postalCode: '10115',
        city: 'Berlin',
        country: 'Germany',
      });
    });

    it('should extract partial fields when only some are present', () => {
      const data = {
        start_time: '2025-01-01T10:00:00Z',
        end_time: '2025-01-01T11:00:00Z',
        email: 'john@example.com',
        custom_field: 'ignored',
      };

      const result = service.extractReservedFields(data);

      expect(result).toEqual({
        startTime: '2025-01-01T10:00:00Z',
        endTime: '2025-01-01T11:00:00Z',
        email: 'john@example.com',
      });
      expect(result).not.toHaveProperty('custom_field');
    });

    it('should return empty object when no reserved fields are present', () => {
      const data = {
        custom_field: 'value',
        another_field: 'another value',
      };

      const result = service.extractReservedFields(data);

      expect(result).toEqual({});
    });
  });

  describe('validateRequiredFields', () => {
    it('should pass with valid start and end times', () => {
      const extracted = {
        startTime: '2025-06-01T10:00:00Z',
        endTime: '2025-06-01T11:00:00Z',
      };

      expect(() => service.validateRequiredFields(extracted)).not.toThrow();
    });

    it('should throw BadRequestException when startTime is missing', () => {
      const extracted = {
        endTime: '2025-06-01T11:00:00Z',
      };

      expect(() => service.validateRequiredFields(extracted)).toThrow(BadRequestException);
      expect(() => service.validateRequiredFields(extracted)).toThrow(
        /Missing required fields for appointment.*start_time/,
      );
    });

    it('should throw BadRequestException for invalid date format', () => {
      const extracted = {
        startTime: 'not-a-date',
        endTime: '2025-06-01T11:00:00Z',
      };

      expect(() => service.validateRequiredFields(extracted)).toThrow(BadRequestException);
      expect(() => service.validateRequiredFields(extracted)).toThrow(/Invalid start time format/);
    });

    it('should throw BadRequestException when start time is >= end time', () => {
      const extracted = {
        startTime: '2025-06-01T12:00:00Z',
        endTime: '2025-06-01T11:00:00Z',
      };

      expect(() => service.validateRequiredFields(extracted)).toThrow(BadRequestException);
      expect(() => service.validateRequiredFields(extracted)).toThrow(
        'Start time must be before end time',
      );
    });
  });

  describe('create', () => {
    const calendarFormId = 'cf-1';

    const buildValidDto = () => ({
      data: {
        start_time: new Date(Date.now() + 86400000).toISOString(),
        end_time: new Date(Date.now() + 90000000).toISOString(),
        first_name: 'John',
        email: 'john@example.com',
      },
      metadata: { ip: '127.0.0.1', userAgent: 'Test' },
    });

    it('should create a submission successfully', async () => {
      const calendarForm = createMockCalendarForm({
        id: calendarFormId,
        isActive: true,
      });
      calendarForm.form.schema = null;

      const savedSubmission = createMockFormSubmission({ calendarForm });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      submissionRepo.create!.mockReturnValue(savedSubmission);
      submissionRepo.save!.mockResolvedValue(savedSubmission);

      const result = await service.create(calendarFormId, buildValidDto());

      expect(result).toEqual(savedSubmission);
      expect(submissionRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          calendarForm: { id: calendarFormId },
          status: SubmissionStatus.SUBMITTED,
        }),
      );
      expect(submissionRepo.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when calendarForm not found', async () => {
      calendarFormRepo.findOne!.mockResolvedValue(null);

      await expect(service.create(calendarFormId, buildValidDto())).rejects.toThrow(
        new NotFoundException('Calendar form not found'),
      );

      expect(submissionRepo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when calendarForm is inactive', async () => {
      const calendarForm = createMockCalendarForm({
        id: calendarFormId,
        isActive: false,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(service.create(calendarFormId, buildValidDto())).rejects.toThrow(
        new BadRequestException('This form is not currently accepting submissions'),
      );

      expect(submissionRepo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when schema validation fails', async () => {
      const calendarForm = createMockCalendarForm({
        id: calendarFormId,
        isActive: true,
      });
      calendarForm.form.schema = {
        steps: [{ id: 's1', type: 'custom', title: 'Step', fields: [] }],
      };

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      mockSchemaValidationService.validateSubmission.mockReturnValue({
        isValid: false,
        errors: [{ fieldId: 'email', message: 'Invalid email format' }],
      });

      await expect(service.create(calendarFormId, buildValidDto())).rejects.toThrow(
        BadRequestException,
      );

      expect(submissionRepo.save).not.toHaveBeenCalled();
    });

    it('should log audit after successful creation', async () => {
      const calendarForm = createMockCalendarForm({
        id: calendarFormId,
        isActive: true,
      });
      calendarForm.form.schema = null;

      const savedSubmission = createMockFormSubmission({
        id: 'sub-1',
        calendarForm,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      submissionRepo.create!.mockReturnValue(savedSubmission);
      submissionRepo.save!.mockResolvedValue(savedSubmission);

      await service.create(calendarFormId, buildValidDto());

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.FORM_SUBMISSION.CREATED,
          resourceType: 'form_submission',
          resourceId: 'sub-1',
          status: AuditStatus.SUCCESS,
          metadata: expect.objectContaining({
            calendarFormId,
            calendarId: calendarForm.calendar.id,
            formId: calendarForm.form.id,
          }),
        }),
      );
    });
  });

  describe('getCalendarFormBySlug', () => {
    it('should return the calendar form for the live slugs without resolving redirects', async () => {
      const calendarForm = createMockCalendarForm({ slug: 'consultation' });
      calendarFormRepo.findOne!.mockResolvedValueOnce(calendarForm);

      const result = await service.getCalendarFormBySlug('acme', 'sales', 'consultation');

      expect(result).toBe(calendarForm);
      expect(mockSlugRedirectsService.resolveCalendarFormId).not.toHaveBeenCalled();
    });

    it('should follow slug redirects when the exact path does not exist', async () => {
      const calendarForm = createMockCalendarForm({ id: 'cf-1', slug: 'consultation' });
      calendarFormRepo.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce(calendarForm);
      mockSlugRedirectsService.resolveCalendarFormId.mockResolvedValueOnce('cf-1');

      const result = await service.getCalendarFormBySlug('old-acme', 'old-sales', 'old-form');

      expect(result).toBe(calendarForm);
      expect(mockSlugRedirectsService.resolveCalendarFormId).toHaveBeenCalledWith(
        'old-acme',
        'old-sales',
        'old-form',
      );
      expect(calendarFormRepo.findOne).toHaveBeenLastCalledWith({
        where: { id: 'cf-1' },
        relations: ['calendar', 'calendar.organization', 'form'],
      });
    });

    it('should throw NotFoundException when neither a live slug nor a redirect matches', async () => {
      calendarFormRepo.findOne!.mockResolvedValueOnce(null);
      mockSlugRedirectsService.resolveCalendarFormId.mockResolvedValueOnce(null);

      await expect(service.getCalendarFormBySlug('acme', 'sales', 'missing')).rejects.toThrow(
        NotFoundException,
      );
      expect(calendarFormRepo.findOne).toHaveBeenCalledTimes(1);
    });

    it('should apply the active checks to a redirected calendar form', async () => {
      const calendarForm = createMockCalendarForm({ id: 'cf-1', isActive: false });
      calendarFormRepo.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce(calendarForm);
      mockSlugRedirectsService.resolveCalendarFormId.mockResolvedValueOnce('cf-1');

      await expect(service.getCalendarFormBySlug('acme', 'sales', 'old-form')).rejects.toThrow(
        new BadRequestException('This booking form is not currently available'),
      );
    });
  });

  describe('findById', () => {
    it('should return submission when found', async () => {
      const submission = createMockFormSubmission({ id: 'sub-1' });
      submissionRepo.findOne!.mockResolvedValue(submission);

      const result = await service.findById('sub-1');

      expect(result).toEqual(submission);
      expect(submissionRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'sub-1' },
        relations: ['calendarForm', 'calendarForm.calendar', 'calendarForm.form'],
      });
    });

    it('should throw NotFoundException when submission not found', async () => {
      submissionRepo.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Submission not found'),
      );
    });
  });

  describe('findByCalendarFormPaginated', () => {
    it('should return default paginated results', async () => {
      const mockQueryBuilder = createMockQueryBuilder<FormSubmission>();
      submissionRepo.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [createMockFormSubmission()],
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      const result = await service.findByCalendarFormPaginated('cf-1', {});

      expect(result.items).toHaveLength(1);
      expect(result.meta.currentPage).toBe(1);
      expect(result.meta.itemsPerPage).toBe(20);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'submission.calendarFormId = :calendarFormId',
        { calendarFormId: 'cf-1' },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('submission.submittedAt', 'DESC');
    });

    it('should apply status filter when provided', async () => {
      const mockQueryBuilder = createMockQueryBuilder<FormSubmission>();
      submissionRepo.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 10,
          totalPages: 0,
          currentPage: 1,
        },
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      await service.findByCalendarFormPaginated('cf-1', {
        status: SubmissionStatus.COMPLETED,
        limit: 10,
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('submission.status = :status', {
        status: SubmissionStatus.COMPLETED,
      });
    });

    it('should use provided page and limit', async () => {
      const mockQueryBuilder = createMockQueryBuilder<FormSubmission>();
      submissionRepo.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 50,
          itemsPerPage: 5,
          totalPages: 10,
          currentPage: 3,
        },
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      const result = await service.findByCalendarFormPaginated('cf-1', {
        page: 3,
        limit: 5,
      });

      expect(paginate).toHaveBeenCalledWith(expect.anything(), { page: 3, limit: 5 });
      expect(result.meta.totalPages).toBe(10);
      expect(result.meta.currentPage).toBe(3);
    });
  });

  describe('updateStatus', () => {
    it('should update status with user actor when userId is provided', async () => {
      const submission = createMockFormSubmission({
        id: 'sub-1',
        status: SubmissionStatus.SUBMITTED,
      });
      const updatedSubmission = createMockFormSubmission({
        id: 'sub-1',
        status: SubmissionStatus.COMPLETED,
      });

      submissionRepo.findOne!.mockResolvedValue(submission);
      submissionRepo.save!.mockResolvedValue(updatedSubmission);

      const result = await service.updateStatus('sub-1', SubmissionStatus.COMPLETED, 'user-1');

      expect(result.status).toBe(SubmissionStatus.COMPLETED);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM_SUBMISSION.STATUS_UPDATED,
          resourceType: 'form_submission',
          resourceId: 'sub-1',
          status: AuditStatus.SUCCESS,
          changes: {
            status: { old: SubmissionStatus.SUBMITTED, new: SubmissionStatus.COMPLETED },
          },
        }),
      );
    });

    it('should update status with system actor when no userId is provided', async () => {
      const submission = createMockFormSubmission({
        id: 'sub-1',
        status: SubmissionStatus.SUBMITTED,
      });
      const updatedSubmission = createMockFormSubmission({
        id: 'sub-1',
        status: SubmissionStatus.PROCESSING,
      });

      submissionRepo.findOne!.mockResolvedValue(submission);
      submissionRepo.save!.mockResolvedValue(updatedSubmission);

      await service.updateStatus('sub-1', SubmissionStatus.PROCESSING);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: undefined,
          actorType: ActorType.SYSTEM,
        }),
      );
    });
  });

  describe('delete', () => {
    it('should delete submission and log audit', async () => {
      const calendarForm = createMockCalendarForm({ id: 'cf-1' });
      const submission = createMockFormSubmission({
        id: 'sub-1',
        calendarForm,
      });

      submissionRepo.findOne!.mockResolvedValue(submission);
      submissionRepo.delete!.mockResolvedValue({ affected: 1 });

      await service.delete('sub-1', 'user-1');

      expect(submissionRepo.delete).toHaveBeenCalledWith('sub-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM_SUBMISSION.DELETED,
          resourceType: 'form_submission',
          resourceId: 'sub-1',
          status: AuditStatus.SUCCESS,
          metadata: {
            calendarFormId: 'cf-1',
          },
        }),
      );
    });
  });
});
