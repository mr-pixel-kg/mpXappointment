import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';

import {
  createMockRepository,
  createMockQueryBuilder,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockCalendar,
  resetCalendarFactory,
  createMockCalendarForm,
  resetCalendarFormFactory,
  createMockForm,
  resetFormFactory,
  createMockOrganization,
  resetOrganizationFactory,
} from '../../test/factories';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { FormsService } from '../forms/forms.service';
import { CalendarForm } from './entities/calendar-form.entity';
import { CalendarFormsService } from './calendar-forms.service';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

describe('CalendarFormsService', () => {
  let service: CalendarFormsService;
  let calendarFormRepository: MockRepository<CalendarForm>;
  let mockFormsService: jest.Mocked<FormsService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockQueryBuilder: ReturnType<typeof createMockQueryBuilder>;

  beforeEach(async () => {
    resetCalendarFactory();
    resetCalendarFormFactory();
    resetFormFactory();
    resetOrganizationFactory();

    calendarFormRepository = createMockRepository<CalendarForm>();
    mockQueryBuilder = createMockQueryBuilder();

    calendarFormRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

    mockFormsService = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<FormsService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarFormsService,
        { provide: getRepositoryToken(CalendarForm), useValue: calendarFormRepository },
        { provide: FormsService, useValue: mockFormsService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<CalendarFormsService>(CalendarFormsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('attachForm', () => {
    const userId = 'user-1';

    it('should attach form to calendar and log audit', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockCalendar = createMockCalendar({
        id: 'cal-1',
        name: 'My Calendar',
        organization: mockOrg,
      });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Booking Form',
        slug: 'booking-form',
        organization: mockOrg,
      });

      mockFormsService.findById.mockResolvedValue(mockForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(null);
      mockQueryBuilder.getRawMany!.mockResolvedValue([]);

      const createdCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'booking-form',
      });

      calendarFormRepository.create!.mockReturnValue(createdCalendarForm);
      calendarFormRepository.save!.mockResolvedValue(createdCalendarForm);

      calendarFormRepository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(createdCalendarForm);

      calendarFormRepository.findOne!.mockReset();
      calendarFormRepository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(createdCalendarForm);

      const result = await service.attachForm(mockCalendar, userId, {
        formId: 'form-1',
      });

      expect(result.id).toBe('cf-1');
      expect(result.slug).toBe('booking-form');
      expect(result.calendarId).toBe('cal-1');
      expect(result.form.id).toBe('form-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_FORM.ATTACHED,
          resourceType: 'calendar_form',
          resourceId: 'cf-1',
          resourceName: 'My Calendar - Booking Form',
          status: AuditStatus.SUCCESS,
          metadata: {
            calendarId: 'cal-1',
            formId: 'form-1',
            slug: 'booking-form',
          },
        }),
      );
    });

    it('should use custom slug when provided in dto', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: mockOrg });
      const mockForm = createMockForm({
        id: 'form-1',
        slug: 'booking-form',
        organization: mockOrg,
      });

      mockFormsService.findById.mockResolvedValue(mockForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(null);

      const createdCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'custom-slug',
      });

      calendarFormRepository.create!.mockReturnValue(createdCalendarForm);
      calendarFormRepository.save!.mockResolvedValue(createdCalendarForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(createdCalendarForm);

      const result = await service.attachForm(mockCalendar, userId, {
        formId: 'form-1',
        slug: 'custom-slug',
      });

      expect(result.slug).toBe('custom-slug');
      expect(calendarFormRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when form belongs to different organization', async () => {
      const orgA = createMockOrganization({ id: 'org-a' });
      const orgB = createMockOrganization({ id: 'org-b' });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: orgA });
      const mockForm = createMockForm({ id: 'form-1', organization: orgB });

      mockFormsService.findById.mockResolvedValue(mockForm);

      await expect(service.attachForm(mockCalendar, userId, { formId: 'form-1' })).rejects.toThrow(
        new BadRequestException('Form must belong to the same organization as the calendar'),
      );

      expect(calendarFormRepository.save).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when form is already attached', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: mockOrg });
      const mockForm = createMockForm({ id: 'form-1', organization: mockOrg });
      const existingCalendarForm = createMockCalendarForm({
        calendar: mockCalendar,
        form: mockForm,
      });

      mockFormsService.findById.mockResolvedValue(mockForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(existingCalendarForm);

      await expect(service.attachForm(mockCalendar, userId, { formId: 'form-1' })).rejects.toThrow(
        new BadRequestException('Form is already attached to this calendar'),
      );

      expect(calendarFormRepository.save).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should generate unique slug when collision exists', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: mockOrg });
      const mockForm = createMockForm({ id: 'form-1', slug: 'booking', organization: mockOrg });

      mockFormsService.findById.mockResolvedValue(mockForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(null);

      mockQueryBuilder.getRawMany!.mockResolvedValue([
        { cf_slug: 'booking' },
        { cf_slug: 'booking-1' },
      ]);

      const createdCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'booking-2',
      });

      calendarFormRepository.create!.mockReturnValue(createdCalendarForm);
      calendarFormRepository.save!.mockResolvedValue(createdCalendarForm);
      calendarFormRepository.findOne!.mockResolvedValueOnce(createdCalendarForm);

      const result = await service.attachForm(mockCalendar, userId, {
        formId: 'form-1',
      });

      expect(result.slug).toBe('booking-2');
      expect(calendarFormRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: 'booking-2' }),
      );
    });
  });

  describe('findById', () => {
    it('should return calendar form with relations', async () => {
      const mockCalendarForm = createMockCalendarForm({ id: 'cf-1' });
      calendarFormRepository.findOne!.mockResolvedValue(mockCalendarForm);

      const result = await service.findById('cf-1');

      expect(result).toEqual(mockCalendarForm);
      expect(calendarFormRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'cf-1' },
        relations: ['calendar', 'calendar.organization', 'form'],
      });
    });

    it('should throw NotFoundException when calendar form not found', async () => {
      calendarFormRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Calendar form not found'),
      );
    });
  });

  describe('findByCalendarPaginated', () => {
    it('should return paginated results with default params', async () => {
      const mockCalendarForm = createMockCalendarForm();
      (paginate as jest.Mock).mockResolvedValue({
        items: [mockCalendarForm],
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      });

      const result = await service.findByCalendarPaginated('cal-1', {});

      expect(result.items).toHaveLength(1);
      expect(result.meta.itemsPerPage).toBe(20);
      expect(result.meta.currentPage).toBe(1);
      expect(paginate).toHaveBeenCalledWith(expect.anything(), { page: 1, limit: 20 });
    });

    it('should apply isActive filter when provided', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 10,
          totalPages: 0,
          currentPage: 1,
        },
      });

      const result = await service.findByCalendarPaginated('cal-1', {
        page: 1,
        limit: 10,
        isActive: true,
      });

      expect(result.items).toHaveLength(0);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('calendarForm.isActive = :isActive', {
        isActive: true,
      });
    });

    it('should return empty results when no forms attached', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      const result = await service.findByCalendarPaginated('cal-1', {});

      expect(result.items).toHaveLength(0);
      expect(result.meta.totalItems).toBe(0);
    });
  });

  describe('update', () => {
    const userId = 'user-1';

    it('should update slug, isActive, confirmationRequired and log audit', async () => {
      const mockCalendar = createMockCalendar({ id: 'cal-1', name: 'My Calendar' });
      const mockForm = createMockForm({ id: 'form-1', name: 'Booking Form' });
      const existingCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'old-slug',
        isActive: true,
        confirmationRequired: false,
      });

      const updatedCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'new-slug',
        isActive: false,
        confirmationRequired: true,
      });

      calendarFormRepository
        .findOne!.mockResolvedValueOnce(existingCalendarForm)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(updatedCalendarForm);

      calendarFormRepository.save!.mockResolvedValue(updatedCalendarForm);

      const result = await service.update('cf-1', userId, {
        slug: 'new-slug',
        isActive: false,
        confirmationRequired: true,
      });

      expect(result.slug).toBe('new-slug');
      expect(result.isActive).toBe(false);
      expect(result.confirmationRequired).toBe(true);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_FORM.UPDATED,
          resourceType: 'calendar_form',
          resourceId: 'cf-1',
          resourceName: 'My Calendar - Booking Form',
          status: AuditStatus.SUCCESS,
          changes: {
            slug: { old: 'old-slug', new: 'new-slug' },
            isActive: { old: true, new: false },
            confirmationRequired: { old: false, new: true },
          },
        }),
      );
    });

    it('should throw BadRequestException when slug is already in use', async () => {
      const mockCalendar = createMockCalendar({ id: 'cal-1' });
      const existingCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        slug: 'current-slug',
      });

      const conflictingCalendarForm = createMockCalendarForm({
        id: 'cf-other',
        calendar: mockCalendar,
        slug: 'taken-slug',
      });

      calendarFormRepository
        .findOne!.mockResolvedValueOnce(existingCalendarForm)
        .mockResolvedValueOnce(conflictingCalendarForm);

      await expect(service.update('cf-1', userId, { slug: 'taken-slug' })).rejects.toThrow(
        new BadRequestException('Slug is already in use for this calendar'),
      );

      expect(calendarFormRepository.save).not.toHaveBeenCalled();
    });

    it('should not log audit when there are no actual changes', async () => {
      const mockCalendar = createMockCalendar({ id: 'cal-1' });
      const mockForm = createMockForm({ id: 'form-1' });
      const existingCalendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'same-slug',
        isActive: true,
        confirmationRequired: false,
      });

      calendarFormRepository
        .findOne!.mockResolvedValueOnce(existingCalendarForm)
        .mockResolvedValueOnce(existingCalendarForm);

      await service.update('cf-1', userId, {
        isActive: true,
        confirmationRequired: false,
      });

      expect(calendarFormRepository.save).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when calendar form does not exist', async () => {
      calendarFormRepository.findOne!.mockResolvedValue(null);

      await expect(service.update('nonexistent', userId, { slug: 'new-slug' })).rejects.toThrow(
        new NotFoundException('Calendar form not found'),
      );
    });
  });

  describe('detach', () => {
    const userId = 'user-1';

    it('should detach form and log audit', async () => {
      const mockCalendar = createMockCalendar({ id: 'cal-1', name: 'My Calendar' });
      const mockForm = createMockForm({ id: 'form-1', name: 'Booking Form' });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
      });

      calendarFormRepository.findOne!.mockResolvedValue(calendarForm);
      calendarFormRepository.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.detach('cf-1', userId);

      expect(calendarFormRepository.delete).toHaveBeenCalledWith('cf-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.CALENDAR_FORM.DETACHED,
          resourceType: 'calendar_form',
          resourceId: 'cf-1',
          resourceName: 'My Calendar - Booking Form',
          status: AuditStatus.SUCCESS,
          metadata: {
            calendarId: 'cal-1',
            formId: 'form-1',
          },
        }),
      );
    });

    it('should throw NotFoundException when calendar form does not exist', async () => {
      calendarFormRepository.findOne!.mockResolvedValue(null);

      await expect(service.detach('nonexistent', userId)).rejects.toThrow(
        new NotFoundException('Calendar form not found'),
      );

      expect(calendarFormRepository.delete).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('toResponse', () => {
    it('should map calendar form entity to response DTO', () => {
      const mockCalendar = createMockCalendar({ id: 'cal-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Booking Form',
        slug: 'booking-form',
        description: 'A booking form',
        isActive: true,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar: mockCalendar,
        form: mockForm,
        slug: 'my-slug',
        isActive: true,
        confirmationRequired: false,
      });

      const result = service.toResponse(calendarForm);

      expect(result).toEqual({
        id: 'cf-1',
        calendarId: 'cal-1',
        form: {
          id: 'form-1',
          name: 'Booking Form',
          slug: 'booking-form',
          description: 'A booking form',
          isActive: true,
          faviconUrl: null,
        },
        slug: 'my-slug',
        isActive: true,
        confirmationRequired: false,
        createdAt: calendarForm.createdAt,
        updatedAt: calendarForm.updatedAt,
      });
    });

    it('should handle null calendar by returning empty string for calendarId', () => {
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        slug: 'test-form',
        description: null,
        isActive: true,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        form: mockForm,
        slug: 'test-slug',
      });
      (calendarForm as any).calendar = null;

      const result = service.toResponse(calendarForm);

      expect(result.calendarId).toBe('');
      expect(result.form.description).toBeNull();
    });
  });
});
