import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull, QueryFailedError } from 'typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockQueryBuilder,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockCalendar,
  createMockCalendarForm,
  createMockForm,
  createMockOrganization,
} from '../../test/factories';
import { AuditService } from '../audit/audit.service';
import { EventTypes } from '../audit/constants/audit.constants';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { Form } from '../forms/entities/form.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { SlugRedirectTargetType } from './dto/slug-redirect-response.dto';
import {
  SlugRedirect,
  SlugRedirectOrigin,
  SlugRedirectSegment,
} from './entities/slug-redirect.entity';
import { SlugRedirectsService, type SlugRedirectRule } from './slug-redirects.service';

describe('SlugRedirectsService', () => {
  let service: SlugRedirectsService;
  let redirectRepository: MockRepository<SlugRedirect>;
  let organizationRepository: MockRepository<Organization>;
  let calendarRepository: MockRepository<Calendar>;
  let calendarFormRepository: MockRepository<CalendarForm>;
  let formRepository: MockRepository<Form>;
  let mockAuditService: jest.Mocked<AuditService>;
  let redirectQueryBuilder: MockQueryBuilder;
  let calendarFormQueryBuilder: MockQueryBuilder;

  const calendarRule: SlugRedirectRule = {
    segment: SlugRedirectSegment.CALENDAR,
    organizationId: 'org-1',
    calendarId: 'cal-1',
  };

  const bookingFormRule: SlugRedirectRule = {
    segment: SlugRedirectSegment.BOOKING_FORM,
    organizationId: 'org-1',
    calendarId: 'cal-1',
    calendarFormId: 'cf-1',
  };

  const formRule: SlugRedirectRule = {
    segment: SlugRedirectSegment.BOOKING_FORM,
    organizationId: 'org-1',
    formId: 'form-1',
  };

  beforeEach(async () => {
    redirectRepository = createMockRepository<SlugRedirect>();
    organizationRepository = createMockRepository<Organization>();
    calendarRepository = createMockRepository<Calendar>();
    calendarFormRepository = createMockRepository<CalendarForm>();
    formRepository = createMockRepository<Form>();

    for (const repository of [
      redirectRepository,
      organizationRepository,
      calendarRepository,
      calendarFormRepository,
      formRepository,
    ]) {
      repository.exists!.mockResolvedValue(false);
      repository.findOne!.mockResolvedValue(null);
    }
    redirectRepository.delete!.mockResolvedValue({ affected: 0 });
    redirectRepository.create!.mockImplementation((data) => ({ ...data }));
    redirectRepository.save!.mockImplementation((data) =>
      Promise.resolve({ id: 'redirect-new', ...data }),
    );

    redirectQueryBuilder = createMockQueryBuilder();
    redirectQueryBuilder.execute!.mockResolvedValue({ affected: 1 });
    redirectQueryBuilder.getOne!.mockResolvedValue(null);
    redirectRepository.createQueryBuilder!.mockReturnValue(redirectQueryBuilder);

    calendarFormQueryBuilder = createMockQueryBuilder();
    calendarFormQueryBuilder.getOne!.mockResolvedValue(null);
    calendarFormQueryBuilder.getExists!.mockResolvedValue(false);
    calendarFormRepository.createQueryBuilder!.mockReturnValue(calendarFormQueryBuilder);

    mockAuditService = { log: jest.fn() } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SlugRedirectsService,
        { provide: getRepositoryToken(SlugRedirect), useValue: redirectRepository },
        { provide: getRepositoryToken(Organization), useValue: organizationRepository },
        { provide: getRepositoryToken(Calendar), useValue: calendarRepository },
        { provide: getRepositoryToken(CalendarForm), useValue: calendarFormRepository },
        { provide: getRepositoryToken(Form), useValue: formRepository },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get(SlugRedirectsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('claimSlug', () => {
    it('should delete organization rules with the slug globally', async () => {
      await service.claimSlug({ segment: SlugRedirectSegment.ORGANIZATION }, 'acme');

      expect(redirectRepository.delete).toHaveBeenCalledWith({
        segment: SlugRedirectSegment.ORGANIZATION,
        sourceSlug: 'acme',
      });
    });

    it('should only delete org-wide booking form rules when no calendar is given', async () => {
      await service.claimSlug(
        { segment: SlugRedirectSegment.BOOKING_FORM, organizationId: 'org-1' },
        'intro',
      );

      expect(redirectRepository.delete).toHaveBeenCalledWith({
        segment: SlugRedirectSegment.BOOKING_FORM,
        sourceSlug: 'intro',
        organization: { id: 'org-1' },
        scopeCalendar: IsNull(),
      });
    });

    it('should run on the given entity manager', async () => {
      const managerRepository = createMockRepository<SlugRedirect>();
      managerRepository.delete!.mockResolvedValue({ affected: 1 });
      const manager = { getRepository: jest.fn().mockReturnValue(managerRepository) };

      await service.claimSlug(
        { segment: SlugRedirectSegment.CALENDAR, organizationId: 'org-1' },
        'sales',
        manager as never,
      );

      expect(manager.getRepository).toHaveBeenCalledWith(SlugRedirect);
      expect(managerRepository.delete).toHaveBeenCalled();
      expect(redirectRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('recordSlugChange', () => {
    it('should do nothing when the slug did not change', async () => {
      await service.recordSlugChange(calendarRule, 'same', 'same');

      expect(redirectRepository.delete).not.toHaveBeenCalled();
      expect(redirectRepository.save).not.toHaveBeenCalled();
    });

    it('should claim the new slug and record the old one for a calendar', async () => {
      await service.recordSlugChange(calendarRule, 'old-cal', 'new-cal');

      expect(redirectRepository.delete).toHaveBeenCalledWith({
        segment: SlugRedirectSegment.CALENDAR,
        sourceSlug: 'new-cal',
        organization: { id: 'org-1' },
      });
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          segment: SlugRedirectSegment.CALENDAR,
          sourceSlug: 'old-cal',
          organization: { id: 'org-1' },
          scopeCalendar: null,
          targetCalendar: { id: 'cal-1' },
          targetCalendarForm: null,
          targetForm: null,
          origin: SlugRedirectOrigin.AUTO,
          isActive: true,
        }),
      );
    });

    it('should scope booking form rules to their calendar', async () => {
      await service.recordSlugChange(bookingFormRule, 'old-form', 'new-form');

      expect(redirectRepository.delete).toHaveBeenCalledWith({
        segment: SlugRedirectSegment.BOOKING_FORM,
        sourceSlug: 'new-form',
        scopeCalendar: { id: 'cal-1' },
      });
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceSlug: 'old-form',
          scopeCalendar: { id: 'cal-1' },
          targetCalendarForm: { id: 'cf-1' },
          targetForm: null,
        }),
      );
    });

    it('should record form rules for every calendar of the organization', async () => {
      await service.recordSlugChange(formRule, 'form1', 'form2');

      expect(redirectRepository.delete).toHaveBeenCalledWith({
        segment: SlugRedirectSegment.BOOKING_FORM,
        sourceSlug: 'form2',
        organization: { id: 'org-1' },
        scopeCalendar: IsNull(),
      });
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceSlug: 'form1',
          scopeCalendar: null,
          targetCalendarForm: null,
          targetForm: { id: 'form-1' },
        }),
      );
    });

    it('should take over an existing rule for the old slug and reactivate it', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-1',
        sourceSlug: 'old-cal',
        origin: SlugRedirectOrigin.MANUAL,
        isActive: false,
      });

      await service.recordSlugChange(calendarRule, 'old-cal', 'new-cal');

      expect(redirectRepository.create).not.toHaveBeenCalled();
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'redirect-1',
          targetCalendar: { id: 'cal-1' },
          origin: SlugRedirectOrigin.AUTO,
          isActive: true,
        }),
      );
    });
  });

  describe('resolveCalendarFormId', () => {
    beforeEach(() => {
      organizationRepository.findOne!.mockResolvedValue({ id: 'org-1' });
      calendarRepository.findOne!.mockResolvedValue({ id: 'cal-1' });
    });

    it('should resolve live slugs without consulting redirects', async () => {
      calendarFormRepository.findOne!.mockResolvedValue({ id: 'cf-1' });

      const result = await service.resolveCalendarFormId('acme', 'sales', 'intro');

      expect(result).toBe('cf-1');
      expect(redirectRepository.findOne).not.toHaveBeenCalled();
      expect(redirectQueryBuilder.execute).not.toHaveBeenCalled();
    });

    it('should follow an organization rule of a non-deleted organization', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);
      redirectQueryBuilder.getOne!.mockResolvedValue({
        id: 'redirect-org',
        organization: { id: 'org-1' },
      });
      calendarFormRepository.findOne!.mockResolvedValue({ id: 'cf-1' });

      const result = await service.resolveCalendarFormId('old-acme', 'sales', 'intro');

      expect(result).toBe('cf-1');
      expect(redirectQueryBuilder.andWhere).toHaveBeenCalledWith('organization.deletedAt IS NULL');
      expect(redirectQueryBuilder.execute).toHaveBeenCalled();
    });

    it('should follow an active calendar rule and count the hit', async () => {
      calendarRepository.findOne!.mockResolvedValueOnce(null);
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-cal',
        targetCalendar: { id: 'cal-1' },
      });
      calendarFormRepository.findOne!.mockResolvedValue({ id: 'cf-1' });

      const result = await service.resolveCalendarFormId('acme', 'old-sales', 'intro');

      expect(result).toBe('cf-1');
      expect(redirectRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            segment: SlugRedirectSegment.CALENDAR,
            sourceSlug: 'old-sales',
            organization: { id: 'org-1' },
            isActive: true,
          }),
        }),
      );
      expect(redirectQueryBuilder.where).toHaveBeenCalledWith('id = :id', { id: 'redirect-cal' });
    });

    it('should prefer the calendar rule over the organization-wide form rule', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-scoped',
        targetCalendarForm: { id: 'cf-9' },
      });

      const result = await service.resolveCalendarFormId('acme', 'sales', 'old-intro');

      expect(result).toBe('cf-9');
      expect(redirectRepository.findOne).toHaveBeenCalledTimes(1);
      expect(redirectRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ scopeCalendar: { id: 'cal-1' } }),
        }),
      );
    });

    it('should resolve a form rule to that form in the requested calendar', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 'redirect-form',
        targetForm: { id: 'form-1' },
      });
      calendarFormQueryBuilder.getOne!.mockResolvedValue({ id: 'cf-7' });

      const result = await service.resolveCalendarFormId('acme', 'sales', 'form1');

      expect(result).toBe('cf-7');
      expect(redirectRepository.findOne).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            organization: { id: 'org-1' },
            scopeCalendar: IsNull(),
          }),
        }),
      );
      expect(calendarFormQueryBuilder.where).toHaveBeenCalledWith(
        'calendarForm.calendarId = :calendarId',
        { calendarId: 'cal-1' },
      );
      expect(calendarFormQueryBuilder.andWhere).toHaveBeenCalledWith('form.id = :formId', {
        formId: 'form-1',
      });
      expect(redirectQueryBuilder.execute).toHaveBeenCalled();
    });

    it('should not apply a form rule in a calendar where the form is not attached', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 'redirect-form',
        targetForm: { id: 'form-1' },
      });

      const result = await service.resolveCalendarFormId('acme', 'support', 'form1');

      expect(result).toBeNull();
      expect(redirectQueryBuilder.execute).not.toHaveBeenCalled();
    });

    it('should return null when the organization cannot be resolved', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);

      const result = await service.resolveCalendarFormId('nope', 'sales', 'intro');

      expect(result).toBeNull();
      expect(calendarRepository.findOne).not.toHaveBeenCalled();
    });

    it('should not fail the lookup when counting the hit fails', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-scoped',
        targetCalendarForm: { id: 'cf-9' },
      });
      redirectQueryBuilder.execute!.mockRejectedValue(new Error('db down'));

      await expect(service.resolveCalendarFormId('acme', 'sales', 'old')).resolves.toBe('cf-9');
    });
  });

  describe('create', () => {
    const organization = createMockOrganization({ id: 'org-1', slug: 'acme' });

    const mockSavedResponse = (overrides: Partial<SlugRedirect>) => {
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-new',
        origin: SlugRedirectOrigin.MANUAL,
        organization,
        scopeCalendar: null,
        targetCalendar: null,
        targetCalendarForm: null,
        targetForm: null,
        isActive: true,
        hitCount: 0,
        lastHitAt: null,
        createdAt: new Date(),
        ...overrides,
      });
    };

    beforeEach(() => {
      organizationRepository.exists!.mockResolvedValueOnce(true);
    });

    it('should throw NotFoundException when the organization does not exist', async () => {
      organizationRepository.exists!.mockReset().mockResolvedValue(false);

      await expect(
        service.create('user-1', {
          organizationId: 'org-x',
          segment: SlugRedirectSegment.ORGANIZATION,
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create an organization alias and log audit', async () => {
      mockSavedResponse({ segment: SlugRedirectSegment.ORGANIZATION, sourceSlug: 'acme-old' });

      const result = await service.create('user-1', {
        organizationId: 'org-1',
        segment: SlugRedirectSegment.ORGANIZATION,
        sourceSlug: 'acme-old',
      });

      expect(organizationRepository.exists).toHaveBeenLastCalledWith({
        where: { slug: 'acme-old' },
      });
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          segment: SlugRedirectSegment.ORGANIZATION,
          sourceSlug: 'acme-old',
          origin: SlugRedirectOrigin.MANUAL,
          createdBy: { id: 'user-1' },
        }),
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.SLUG_REDIRECT.CREATED,
          metadata: { segment: SlugRedirectSegment.ORGANIZATION, organizationId: 'org-1' },
        }),
      );
      expect(result.sourcePath).toBe('/acme-old');
      expect(result.targetPath).toBe('/acme');
    });

    it('should reject an organization alias with a target', async () => {
      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.ORGANIZATION,
          targetCalendarId: 'cal-1',
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an organization alias that a live organization uses', async () => {
      organizationRepository.exists!.mockResolvedValueOnce(true);

      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.ORGANIZATION,
          sourceSlug: 'other-org',
        }),
      ).rejects.toThrow(ConflictException);
      expect(redirectRepository.save).not.toHaveBeenCalled();
    });

    it('should require a target calendar for a calendar alias', async () => {
      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.CALENDAR,
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when the calendar is not in the organization', async () => {
      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.CALENDAR,
          targetCalendarId: 'cal-x',
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a calendar alias that a live calendar uses', async () => {
      calendarRepository.exists!.mockResolvedValueOnce(true).mockResolvedValueOnce(true);

      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.CALENDAR,
          targetCalendarId: 'cal-1',
          sourceSlug: 'support',
        }),
      ).rejects.toThrow('This slug is already in use');
    });

    it('should derive the calendar scope from the target booking form', async () => {
      const calendar = createMockCalendar({ id: 'cal-1', slug: 'sales', organization });
      calendarFormRepository.findOne!.mockResolvedValueOnce({ id: 'cf-1', calendar });
      mockSavedResponse({
        segment: SlugRedirectSegment.BOOKING_FORM,
        sourceSlug: 'promo',
        scopeCalendar: calendar,
        targetCalendarForm: createMockCalendarForm({ id: 'cf-1', slug: 'intro', calendar }),
      });

      const result = await service.create('user-1', {
        organizationId: 'org-1',
        segment: SlugRedirectSegment.BOOKING_FORM,
        targetCalendarFormId: 'cf-1',
        sourceSlug: 'promo',
      });

      expect(calendarFormRepository.exists).toHaveBeenCalledWith({
        where: { calendar: { id: 'cal-1' }, slug: 'promo' },
      });
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          scopeCalendar: { id: 'cal-1' },
          targetCalendarForm: { id: 'cf-1' },
          targetForm: null,
        }),
      );
      expect(result.sourcePath).toBe('/acme/sales/promo');
      expect(result.targetPath).toBe('/acme/sales/intro');
    });

    it('should reject a booking form alias with both a booking form and a form target', async () => {
      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.BOOKING_FORM,
          targetCalendarFormId: 'cf-1',
          targetFormId: 'form-1',
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when the booking form is in another organization', async () => {
      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.BOOKING_FORM,
          targetCalendarFormId: 'cf-x',
          sourceSlug: 'alias',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create a form alias that applies in every calendar', async () => {
      const form = createMockForm({ id: 'form-1', name: 'Consultation', slug: 'consultation' });
      formRepository.exists!.mockResolvedValueOnce(true);
      mockSavedResponse({
        segment: SlugRedirectSegment.BOOKING_FORM,
        sourceSlug: 'xy',
        targetForm: form,
      });

      const result = await service.create('user-1', {
        organizationId: 'org-1',
        segment: SlugRedirectSegment.BOOKING_FORM,
        targetFormId: 'form-1',
        sourceSlug: 'xy',
      });

      expect(formRepository.exists).toHaveBeenLastCalledWith({
        where: { organization: { id: 'org-1' }, slug: 'xy' },
      });
      expect(calendarFormQueryBuilder.getExists).toHaveBeenCalled();
      expect(redirectRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          scopeCalendar: null,
          targetCalendarForm: null,
          targetForm: { id: 'form-1' },
        }),
      );
      expect(result.sourcePath).toBe('/acme/*/xy');
      expect(result.targetPath).toBe('/acme/*/consultation');
      expect(result.target).toEqual({
        type: SlugRedirectTargetType.FORM,
        id: 'form-1',
        name: 'Consultation',
      });
    });

    it('should reject a form alias that a booking form uses in a calendar of that form', async () => {
      formRepository.exists!.mockResolvedValueOnce(true);
      calendarFormQueryBuilder.getExists!.mockResolvedValueOnce(true);

      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.BOOKING_FORM,
          targetFormId: 'form-1',
          sourceSlug: 'taken',
        }),
      ).rejects.toThrow('This slug is already in use');
    });

    it('should reject a slug that an existing rule in the namespace uses', async () => {
      calendarRepository.exists!.mockResolvedValueOnce(true);
      redirectRepository.exists!.mockResolvedValueOnce(true);

      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.CALENDAR,
          targetCalendarId: 'cal-1',
          sourceSlug: 'old-sales',
        }),
      ).rejects.toThrow('A redirect with this slug already exists');
    });

    it('should map a concurrent unique violation to a conflict', async () => {
      redirectRepository.save!.mockRejectedValueOnce(
        new QueryFailedError('INSERT', [], Object.assign(new Error('dup'), { code: '23505' })),
      );

      await expect(
        service.create('user-1', {
          organizationId: 'org-1',
          segment: SlugRedirectSegment.ORGANIZATION,
          sourceSlug: 'race',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    const redirect = {
      id: 'redirect-1',
      segment: SlugRedirectSegment.ORGANIZATION,
      sourceSlug: 'old-acme',
      isActive: true,
      organization: createMockOrganization({ id: 'org-1', slug: 'acme' }),
    } as SlugRedirect;

    it('should toggle isActive and log audit', async () => {
      redirectRepository
        .findOne!.mockResolvedValueOnce(redirect)
        .mockResolvedValueOnce({ ...redirect, isActive: false });

      const result = await service.update('redirect-1', 'user-1', { isActive: false });

      expect(redirectRepository.update).toHaveBeenCalledWith('redirect-1', { isActive: false });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.SLUG_REDIRECT.UPDATED,
          changes: { isActive: { old: true, new: false } },
        }),
      );
      expect(result.isActive).toBe(false);
    });

    it('should not write or log when isActive is unchanged', async () => {
      redirectRepository.findOne!.mockResolvedValue(redirect);

      await service.update('redirect-1', 'user-1', { isActive: true });

      expect(redirectRepository.update).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException for an unknown redirect', async () => {
      await expect(service.update('redirect-x', 'user-1', { isActive: false })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete the redirect and log audit', async () => {
      redirectRepository.findOne!.mockResolvedValueOnce({
        id: 'redirect-1',
        segment: SlugRedirectSegment.CALENDAR,
        origin: SlugRedirectOrigin.AUTO,
        sourceSlug: 'old-cal',
        organization: createMockOrganization({ id: 'org-1' }),
      });

      await service.remove('redirect-1', 'user-1');

      expect(redirectRepository.delete).toHaveBeenCalledWith('redirect-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.SLUG_REDIRECT.DELETED,
          metadata: {
            organizationId: 'org-1',
            segment: SlugRedirectSegment.CALENDAR,
            origin: SlugRedirectOrigin.AUTO,
          },
        }),
      );
    });
  });

  describe('toResponse', () => {
    it('should build paths and target for a booking form rule', () => {
      const organization = createMockOrganization({ slug: 'acme' });
      const calendar = createMockCalendar({ slug: 'sales', name: 'Sales', organization });
      const form = createMockForm({ name: 'Consultation' });
      const calendarForm = createMockCalendarForm({ slug: 'consultation', calendar, form });

      const result = service.toResponse(
        {
          id: 'redirect-1',
          segment: SlugRedirectSegment.BOOKING_FORM,
          origin: SlugRedirectOrigin.AUTO,
          sourceSlug: 'intro-call',
          organization,
          scopeCalendar: calendar,
          targetCalendar: null,
          targetCalendarForm: calendarForm,
          targetForm: null,
          isActive: true,
          hitCount: 3,
          lastHitAt: null,
          createdAt: new Date(),
        } as unknown as SlugRedirect,
        true,
      );

      expect(result.sourcePath).toBe('/acme/sales/intro-call');
      expect(result.targetPath).toBe('/acme/sales/consultation');
      expect(result.scope).toEqual({
        calendarId: calendar.id,
        calendarName: 'Sales',
        calendarSlug: 'sales',
      });
      expect(result.target).toEqual({
        type: SlugRedirectTargetType.CALENDAR_FORM,
        id: calendarForm.id,
        name: 'Consultation',
      });
      expect(result.isShadowed).toBe(true);
    });
  });
});
