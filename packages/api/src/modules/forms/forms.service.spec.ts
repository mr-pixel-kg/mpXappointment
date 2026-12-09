import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  createMockSlugRedirectsService,
  type MockRepository,
  type MockSlugRedirectsService,
} from '../../test/mocks';
import {
  createMockForm,
  resetFormFactory,
  createMockOrganization,
  resetOrganizationFactory,
} from '../../test/factories';
import { FormRole } from '../../common/enums/form-role.enum';
import { FormVisibility } from '../../common/enums/form-visibility.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { FormSortField } from './dto/form-query.dto';
import { AdminFormSortField } from './dto/admin-form-query.dto';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { MediaService } from '../media/media.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';
import { FormsService } from './forms.service';
import { TagsService } from '../tags/tags.service';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

import { paginate } from 'nestjs-typeorm-paginate';

describe('FormsService', () => {
  let service: FormsService;
  let formRepository: MockRepository<Form>;
  let formMemberRepository: MockRepository<FormMember>;
  let mockMembershipsService: jest.Mocked<MembershipsService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockQuotaService: jest.Mocked<OrganizationQuotaService>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockMediaService: jest.Mocked<MediaService>;
  let mockImageService: jest.Mocked<ImageService>;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockTagsService: jest.Mocked<TagsService>;
  let calendarFormRepository: MockRepository<CalendarForm>;
  let mockSlugRedirectsService: MockSlugRedirectsService;

  beforeEach(async () => {
    resetFormFactory();
    resetOrganizationFactory();

    formRepository = createMockRepository<Form>();
    formMemberRepository = createMockRepository<FormMember>();
    calendarFormRepository = createMockRepository<CalendarForm>();
    mockSlugRedirectsService = createMockSlugRedirectsService();
    (formRepository.manager as unknown as { getRepository: jest.Mock }).getRepository = jest.fn(
      (entity: unknown) => (entity === CalendarForm ? calendarFormRepository : formRepository),
    );

    mockMembershipsService = {} as unknown as jest.Mocked<MembershipsService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockQuotaService = {
      canAddForm: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    mockStorageService = {
      uploadFile: jest.fn(),
    } as unknown as jest.Mocked<StorageService>;

    mockMediaService = {
      create: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<MediaService>;

    mockImageService = {
      processSquareImage: jest.fn(),
    } as unknown as jest.Mocked<ImageService>;

    mockConfigService = {
      get: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: 'test-bucket' }),
      getOrThrow: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: 'test-bucket' }),
    } as unknown as jest.Mocked<ConfigService>;

    mockTagsService = {
      toTagResponse: jest.fn(),
      loadCalendarTags: jest.fn().mockResolvedValue(new Map()),
      loadFormTags: jest.fn().mockResolvedValue(new Map()),
      syncCalendarTags: jest.fn().mockResolvedValue(undefined),
      syncFormTags: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<TagsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormsService,
        { provide: getRepositoryToken(Form), useValue: formRepository },
        { provide: getRepositoryToken(FormMember), useValue: formMemberRepository },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: MediaService, useValue: mockMediaService },
        { provide: ImageService, useValue: mockImageService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: TagsService, useValue: mockTagsService },
        { provide: SlugRedirectsService, useValue: mockSlugRedirectsService },
      ],
    }).compile();

    service = module.get<FormsService>(FormsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('toFormResponse', () => {
    it('should map entity to response DTO correctly', () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        slug: 'test-form',
        description: 'A test form',
        visibility: FormVisibility.PRIVATE,
        isActive: true,
        organization: mockOrg,
      });

      const result = service.toFormResponse(mockForm, FormRole.OWNER, FormRole.OWNER);

      expect(result).toEqual({
        id: 'form-1',
        name: 'Test Form',
        slug: 'test-form',
        description: 'A test form',
        color: null,
        visibility: FormVisibility.PRIVATE,
        isActive: true,
        browserTitle: null,
        faviconUrl: null,
        stepper: true,
        organizationId: 'org-1',
        role: FormRole.OWNER,
        accessRole: FormRole.OWNER,
        tags: [],
        createdAt: mockForm.createdAt,
        updatedAt: mockForm.updatedAt,
      });
    });

    it('should handle null role', () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({ organization: mockOrg });

      const result = service.toFormResponse(mockForm, null, FormRole.VIEWER);

      expect(result.role).toBeNull();
      expect(result.organizationId).toBe('org-1');
    });
  });

  describe('create', () => {
    const mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        create: jest.fn(),
        save: jest.fn(),
      },
    };

    beforeEach(() => {
      formRepository.manager = {
        connection: { createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner) },
      } as any;
    });

    it('should create form in transaction with generated slug and log audit', async () => {
      const dto = {
        name: 'My New Form',
        description: 'A description',
        visibility: FormVisibility.PRIVATE,
        isActive: true,
      };

      const savedForm = createMockForm({
        id: 'form-new',
        name: 'My New Form',
        slug: 'my-new-form',
        description: 'A description',
        visibility: FormVisibility.PRIVATE,
        isActive: true,
      });

      formRepository.findOne!.mockResolvedValue(null);

      mockQueryRunner.manager.create.mockReturnValueOnce(savedForm).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(savedForm).mockResolvedValueOnce({});

      const result = await service.create('org-1', 'user-1', dto);

      expect(mockSlugRedirectsService.claimSlug).toHaveBeenCalledWith(
        { segment: SlugRedirectSegment.BOOKING_FORM, organizationId: 'org-1' },
        'my-new-form',
        mockQueryRunner.manager,
      );
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        Form,
        expect.objectContaining({
          name: 'My New Form',
          slug: 'my-new-form',
          description: 'A description',
          visibility: FormVisibility.PRIVATE,
          isActive: true,
          organization: { id: 'org-1' },
        }),
      );
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        FormMember,
        expect.objectContaining({
          form: { id: savedForm.id },
          user: { id: 'user-1' },
          role: FormRole.OWNER,
        }),
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(result.id).toBe('form-new');
      expect(result.slug).toBe('my-new-form');
      expect(result.role).toBe(FormRole.OWNER);
      expect(result.organizationId).toBe('org-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM.CREATED,
          resourceType: 'form',
          resourceId: savedForm.id,
          resourceName: savedForm.name,
          status: AuditStatus.SUCCESS,
          metadata: {
            organizationId: 'org-1',
            visibility: FormVisibility.PRIVATE,
          },
        }),
      );
    });

    it('should use provided slug when given in dto', async () => {
      const dto = {
        name: 'My New Form',
        slug: 'custom-slug',
      };

      const savedForm = createMockForm({
        id: 'form-new',
        name: 'My New Form',
        slug: 'custom-slug',
      });

      mockQueryRunner.manager.create.mockReturnValueOnce(savedForm).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(savedForm).mockResolvedValueOnce({});

      const result = await service.create('org-1', 'user-1', dto);

      expect(result.slug).toBe('custom-slug');
      expect(formRepository.findOne).not.toHaveBeenCalled();
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        Form,
        expect.objectContaining({ slug: 'custom-slug' }),
      );
    });
  });

  describe('findById', () => {
    it('should return form with organization relation', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({ id: 'form-1', organization: mockOrg });
      formRepository.findOne!.mockResolvedValue(mockForm);

      const result = await service.findById('form-1');

      expect(result).toEqual(mockForm);
      expect(formRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'form-1' },
        relations: ['organization', 'tags', 'tags.tag'],
      });
    });

    it('should throw NotFoundException when form not found', async () => {
      formRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Form not found'),
      );
    });
  });

  describe('findBySlug', () => {
    it('should return form when found by slug', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        slug: 'test-form',
        organization: mockOrg,
      });
      formRepository.findOne!.mockResolvedValue(mockForm);

      const result = await service.findBySlug('org-1', 'test-form');

      expect(result).toEqual(mockForm);
      expect(formRepository.findOne).toHaveBeenCalledWith({
        where: { organization: { id: 'org-1' }, slug: 'test-form' },
        relations: ['organization', 'tags', 'tags.tag'],
      });
    });

    it('should throw NotFoundException when form not found by slug', async () => {
      formRepository.findOne!.mockResolvedValue(null);

      await expect(service.findBySlug('org-1', 'nonexistent')).rejects.toThrow(
        new NotFoundException('Form not found'),
      );
    });
  });

  describe('update', () => {
    const mockUser = { id: 'user-1' };

    it('should update fields and log audit with changes', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Old Name',
        slug: 'old-slug',
        description: 'Old desc',
        visibility: FormVisibility.PRIVATE,
        organization: mockOrg,
      });
      const mockFormMember = {
        id: 'fm-1',
        role: FormRole.OWNER,
        user: mockUser,
      } as FormMember;

      const dto = { name: 'New Name', slug: 'new-slug', description: 'New desc' };

      const updatedForm = createMockForm({
        id: 'form-1',
        name: 'New Name',
        slug: 'new-slug',
        description: 'New desc',
        visibility: FormVisibility.PRIVATE,
        organization: mockOrg,
      });

      formRepository.update!.mockResolvedValue({ affected: 1 });
      formRepository.findOne!.mockResolvedValue(updatedForm);
      calendarFormRepository.find!.mockResolvedValue([
        { id: 'cf-free', calendar: { id: 'cal-free' } },
        { id: 'cf-taken', calendar: { id: 'cal-taken' } },
      ]);
      calendarFormRepository.exists!.mockImplementation(
        ({ where }: { where: { calendar: { id: string } } }) =>
          Promise.resolve(where.calendar.id === 'cal-taken'),
      );

      const result = await service.update(
        mockForm,
        mockFormMember,
        mockFormMember.role,
        'user-1',
        dto,
      );

      expect(formRepository.update).toHaveBeenCalledWith('form-1', dto);
      expect(calendarFormRepository.find).toHaveBeenCalledWith({
        where: { form: { id: 'form-1' }, slug: 'old-slug' },
        relations: { calendar: true },
      });
      expect(calendarFormRepository.update).toHaveBeenCalledTimes(1);
      expect(calendarFormRepository.update).toHaveBeenCalledWith('cf-free', { slug: 'new-slug' });
      expect(mockSlugRedirectsService.claimSlug).toHaveBeenCalledWith(
        {
          segment: SlugRedirectSegment.BOOKING_FORM,
          organizationId: 'org-1',
          calendarId: 'cal-free',
        },
        'new-slug',
        expect.anything(),
      );
      expect(mockSlugRedirectsService.recordSlugChange).toHaveBeenCalledWith(
        { segment: SlugRedirectSegment.BOOKING_FORM, organizationId: 'org-1', formId: 'form-1' },
        'old-slug',
        'new-slug',
        expect.anything(),
      );
      expect(result.name).toBe('New Name');
      expect(result.slug).toBe('new-slug');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM.UPDATED,
          resourceType: 'form',
          resourceId: 'form-1',
          resourceName: 'Old Name',
          status: AuditStatus.SUCCESS,
          changes: {
            name: { old: 'Old Name', new: 'New Name' },
            slug: { old: 'old-slug', new: 'new-slug' },
            description: { old: 'Old desc', new: 'New desc' },
          },
        }),
      );
    });

    it('should throw ForbiddenException when non-owner changes visibility', async () => {
      const mockForm = createMockForm({
        id: 'form-1',
        visibility: FormVisibility.PRIVATE,
      });
      const mockFormMember = {
        id: 'fm-1',
        role: FormRole.EDITOR,
        user: mockUser,
      } as FormMember;

      const dto = { visibility: FormVisibility.ORGANIZATION };

      await expect(
        service.update(mockForm, mockFormMember, mockFormMember.role, 'user-1', dto),
      ).rejects.toThrow(new ForbiddenException('Only the form owner can change visibility'));
    });

    it('should allow owner to change visibility', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        visibility: FormVisibility.PRIVATE,
        organization: mockOrg,
      });
      const mockFormMember = {
        id: 'fm-1',
        role: FormRole.OWNER,
        user: mockUser,
      } as FormMember;

      const dto = { visibility: FormVisibility.ORGANIZATION };

      const updatedForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        visibility: FormVisibility.ORGANIZATION,
        organization: mockOrg,
      });

      formRepository.update!.mockResolvedValue({ affected: 1 });
      formRepository.findOne!.mockResolvedValue(updatedForm);

      const result = await service.update(
        mockForm,
        mockFormMember,
        mockFormMember.role,
        'user-1',
        dto,
      );

      expect(result.visibility).toBe(FormVisibility.ORGANIZATION);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            visibility: { old: FormVisibility.PRIVATE, new: FormVisibility.ORGANIZATION },
          },
        }),
      );
    });

    it('should not log audit when no changes are detected', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Same Name',
        slug: 'same-slug',
        visibility: FormVisibility.PRIVATE,
        organization: mockOrg,
      });
      const mockFormMember = {
        id: 'fm-1',
        role: FormRole.OWNER,
        user: mockUser,
      } as FormMember;

      const dto = { name: 'Same Name', slug: 'same-slug' };

      formRepository.update!.mockResolvedValue({ affected: 1 });
      formRepository.findOne!.mockResolvedValue(mockForm);

      await service.update(mockForm, mockFormMember, mockFormMember.role, 'user-1', dto);

      expect(formRepository.update).toHaveBeenCalledWith('form-1', dto);
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('updateSchema', () => {
    it('should save schema and log audit', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        schema: null,
        organization: mockOrg,
      });
      const schema = { fields: [{ type: 'text', label: 'Name' }] };

      const updatedForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        schema,
        organization: mockOrg,
      });

      formRepository.save!.mockResolvedValue(mockForm);
      formRepository.findOne!.mockResolvedValue(updatedForm);

      await service.updateSchema(mockForm, 'user-1', schema);

      expect(mockForm.schema).toEqual(schema);
      expect(formRepository.save).toHaveBeenCalledWith(mockForm);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM.SCHEMA_UPDATED,
          resourceType: 'form',
          resourceId: 'form-1',
          resourceName: 'Test Form',
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should return updated form from findById', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        schema: null,
        organization: mockOrg,
      });
      const schema = { fields: [{ type: 'email', label: 'Email' }] };

      const updatedForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        schema,
        organization: mockOrg,
      });

      formRepository.save!.mockResolvedValue(mockForm);
      formRepository.findOne!.mockResolvedValue(updatedForm);

      const result = await service.updateSchema(mockForm, 'user-1', schema);

      expect(result).toEqual(updatedForm);
      expect(formRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'form-1' },
        relations: ['organization', 'tags', 'tags.tag'],
      });
    });
  });

  describe('delete', () => {
    it('should delete form and log audit', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        organization: mockOrg,
      });

      formRepository.delete!.mockResolvedValue({ affected: 1 });

      await service.delete(mockForm, 'user-1');

      expect(formRepository.delete).toHaveBeenCalledWith('form-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.FORM.DELETED,
          resourceType: 'form',
          resourceId: 'form-1',
          resourceName: 'Test Form',
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should include organizationId in audit metadata', async () => {
      const mockOrg = createMockOrganization({ id: 'org-42' });
      const mockForm = createMockForm({
        id: 'form-1',
        name: 'Test Form',
        organization: mockOrg,
      });

      formRepository.delete!.mockResolvedValue({ affected: 1 });

      await service.delete(mockForm, 'user-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { organizationId: 'org-42' },
        }),
      );
    });
  });

  describe('findByOrganizationPaginated', () => {
    const organizationId = 'org-1';
    const userId = 'user-1';
    const orgAccess = { isGlobalAdmin: false, orgRole: OrganizationRole.MEMBER };

    const setupPaginatedMocks = () => {
      const mockFormQb = createMockQueryBuilder<Form>();
      formRepository.createQueryBuilder!.mockReturnValue(mockFormQb as never);

      const mockMemberSubQb = createMockQueryBuilder<FormMember>();
      mockMemberSubQb.getQuery = jest
        .fn()
        .mockReturnValue('SELECT fm."formId" FROM form_members fm WHERE fm."userId" = :userId');
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockMemberSubQb as never);

      return mockFormQb;
    };

    it('should use default params', async () => {
      const mockOrg = createMockOrganization({ id: organizationId });
      const mockForm = createMockForm({ id: 'form-1', organization: mockOrg });
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockForm],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockAllMembersQb = createMockQueryBuilder<FormMember>();
      mockAllMembersQb.getMany!.mockResolvedValue([
        {
          id: 'fm-1',
          role: FormRole.OWNER,
          form: { id: 'form-1' },
          user: { id: 'user-1', firstName: 'John', lastName: 'Doe', avatar: null },
        },
      ]);

      formMemberRepository.createQueryBuilder!.mockReturnValueOnce(mockAllMembersQb as never);

      const result = await service.findByOrganizationPaginated(
        organizationId,
        userId,
        orgAccess,
        {},
      );

      expect(paginate).toHaveBeenCalledWith(mockFormQb, { page: 1, limit: 20 });
      expect(mockFormQb.orderBy).toHaveBeenCalledWith('MIN(gt.position)', 'ASC', 'NULLS FIRST');
      expect(mockFormQb.addOrderBy).toHaveBeenCalledWith('form.name', 'ASC');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].role).toBe(FormRole.OWNER);
      expect(result.items[0].members).toHaveLength(1);
    });

    it('should apply visibility filter', async () => {
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        visibility: FormVisibility.ORGANIZATION,
      });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.visibility = :visibility', {
        visibility: FormVisibility.ORGANIZATION,
      });
    });

    it('should apply isActive filter', async () => {
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        isActive: false,
      });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.isActive = :isActive', {
        isActive: false,
      });
    });

    it('should apply role filter', async () => {
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        role: FormRole.EDITOR,
      });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('fm2."userId" = :userId AND fm2.role = :role'),
        { userId: 'user-1', role: FormRole.EDITOR },
      );
    });

    it('should apply search filter', async () => {
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        search: 'contact',
      });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('LOWER(form.name) LIKE :search', {
        search: '%contact%',
      });
    });

    it('should sort by different fields', async () => {
      const mockFormQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        sort: FormSortField.CREATED_AT,
        order: SortOrder.DESC,
      });

      expect(mockFormQb.orderBy).toHaveBeenCalledWith('MIN(gt.position)', 'ASC', 'NULLS FIRST');
      expect(mockFormQb.addOrderBy).toHaveBeenCalledWith('form.createdAt', 'DESC');
    });

    it('should limit members preview to 5', async () => {
      const mockOrg = createMockOrganization({ id: organizationId });
      const mockForm = createMockForm({ id: 'form-1', organization: mockOrg });
      setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockForm],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const sevenMembers = Array.from({ length: 7 }, (_, i) => ({
        id: `fm-${i}`,
        role: i === 0 ? FormRole.OWNER : FormRole.VIEWER,
        form: { id: 'form-1' },
        user: { id: `user-${i}`, firstName: `User`, lastName: `${i}`, avatar: null },
      }));

      const mockAllMembersQb = createMockQueryBuilder<FormMember>();
      mockAllMembersQb.getMany!.mockResolvedValue(sevenMembers);

      formMemberRepository.createQueryBuilder!.mockReturnValueOnce(mockAllMembersQb as never);

      const result = await service.findByOrganizationPaginated(
        organizationId,
        userId,
        orgAccess,
        {},
      );

      expect(result.items[0].members).toHaveLength(5);
    });

    it('should return empty results', async () => {
      setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const result = await service.findByOrganizationPaginated(
        organizationId,
        userId,
        orgAccess,
        {},
      );

      expect(result.items).toHaveLength(0);
      expect(result.meta.totalItems).toBe(0);
    });
  });

  describe('findAllAdmin', () => {
    const setupAdminMocks = () => {
      const mockFormQb = createMockQueryBuilder<Form>();
      formRepository.createQueryBuilder!.mockReturnValue(mockFormQb as never);
      return mockFormQb;
    };

    it('should return paginated forms with member counts', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockForm = createMockForm({ id: 'form-1', organization: mockOrg });
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockForm],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockMemberCountQb = createMockQueryBuilder<FormMember>();
      (mockMemberCountQb as any).groupBy = jest.fn().mockReturnThis();
      mockMemberCountQb.getRawMany!.mockResolvedValue([{ formId: 'form-1', count: '5' }]);
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockMemberCountQb as never);

      const result = await service.findAllAdmin({});

      expect(paginate).toHaveBeenCalledWith(mockFormQb, { page: 1, limit: 20 });
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('form-1');
      expect(result.items[0].memberCount).toBe(5);
    });

    it('should apply organizationId filter', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ organizationId: 'org-1' });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.organizationId = :organizationId', {
        organizationId: 'org-1',
      });
    });

    it('should apply search filter on name/slug', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ search: 'contact' });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith(
        '(LOWER(form.name) LIKE :search OR LOWER(form.slug) LIKE :search)',
        { search: '%contact%' },
      );
    });

    it('should apply visibility filter', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ visibility: FormVisibility.PRIVATE });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.visibility = :visibility', {
        visibility: FormVisibility.PRIVATE,
      });
    });

    it('should apply isActive filter', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ isActive: true });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.isActive = :isActive', {
        isActive: true,
      });
    });

    it('should apply date range filters', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const createdFrom = '2024-01-01T00:00:00.000Z';
      const createdTo = '2024-12-31T23:59:59.999Z';

      await service.findAllAdmin({ createdFrom, createdTo });

      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
      expect(mockFormQb.andWhere).toHaveBeenCalledWith('form.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    });

    it('should sort by name ASC', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({
        sortBy: AdminFormSortField.NAME,
        sortOrder: SortOrder.ASC,
      });

      expect(mockFormQb.orderBy).toHaveBeenCalledWith('form.name', 'ASC');
    });

    it('should use default sort (createdAt DESC)', async () => {
      const mockFormQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({});

      expect(mockFormQb.orderBy).toHaveBeenCalledWith('form.createdAt', 'DESC');
    });

    it('should handle empty results and skip member count query', async () => {
      setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const result = await service.findAllAdmin({});

      expect(result.items).toHaveLength(0);
      expect(formMemberRepository.createQueryBuilder).not.toHaveBeenCalled();
    });
  });
});
