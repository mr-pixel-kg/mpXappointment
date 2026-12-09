import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockCalendar,
  resetCalendarFactory,
  createMockMedia,
  resetMediaFactory,
  createMockOrganization,
  resetOrganizationFactory,
} from '../../test/factories';
import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../common/enums/calendar-visibility.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { CalendarSortField } from './dto/calendar-query.dto';
import { AdminCalendarSortField } from './dto/admin-calendar-query.dto';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { Calendar } from './entities/calendar.entity';
import { CalendarForm } from './entities/calendar-form.entity';
import { CalendarMember } from './entities/calendar-member.entity';
import { CalendarsService } from './calendars.service';
import { TagsService } from '../tags/tags.service';

const TEST_STORAGE_BUCKET = 'test-bucket';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

import { paginate } from 'nestjs-typeorm-paginate';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import {
  createMockSlugRedirectsService,
  type MockSlugRedirectsService,
} from '../../test/mocks/slug-redirects-service.mock';

describe('CalendarsService', () => {
  let mockSlugRedirectsService: MockSlugRedirectsService;
  let service: CalendarsService;
  let calendarRepository: MockRepository<Calendar>;
  let calendarMemberRepository: MockRepository<CalendarMember>;
  let calendarFormRepository: MockRepository<CalendarForm>;
  let mockOrganizationQuotaService: jest.Mocked<OrganizationQuotaService>;
  let mockMembershipsService: jest.Mocked<MembershipsService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockMediaService: jest.Mocked<MediaService>;
  let mockImageService: jest.Mocked<ImageService>;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockTagsService: jest.Mocked<TagsService>;

  let mockQueryRunner: {
    connect: jest.Mock;
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    release: jest.Mock;
    manager: {
      create: jest.Mock;
      save: jest.Mock;
    };
  };

  beforeEach(async () => {
    resetCalendarFactory();
    resetMediaFactory();
    resetOrganizationFactory();

    calendarRepository = createMockRepository<Calendar>();
    calendarMemberRepository = createMockRepository<CalendarMember>();
    calendarFormRepository = createMockRepository<CalendarForm>();
    const defaultPromotedQb = createMockQueryBuilder<CalendarForm>();
    defaultPromotedQb.getRawMany!.mockResolvedValue([]);
    calendarFormRepository.createQueryBuilder!.mockReturnValue(defaultPromotedQb as never);

    mockQueryRunner = {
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

    calendarRepository.manager = {
      ...(calendarRepository.manager as object),
      connection: {
        createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
      },
    } as any;

    mockOrganizationQuotaService = {
      canAddCalendar: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    mockMembershipsService = {} as unknown as jest.Mocked<MembershipsService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockStorageService = {
      uploadFile: jest.fn().mockResolvedValue({ etag: 'test-etag' }),
      delete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<StorageService>;

    mockMediaService = {
      create: jest.fn(),
      softDelete: jest.fn().mockResolvedValue(undefined),
      getUrl: jest.fn().mockReturnValue('http://localhost:3000/test-url'),
    } as unknown as jest.Mocked<MediaService>;

    mockImageService = {
      processSquareImage: jest.fn().mockResolvedValue({
        buffer: Buffer.from('processed'),
        mimeType: 'image/webp',
        extension: 'webp',
      }),
    } as unknown as jest.Mocked<ImageService>;

    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: TEST_STORAGE_BUCKET }),
    } as unknown as jest.Mocked<ConfigService>;

    mockTagsService = {
      toTagResponse: jest.fn(),
      loadCalendarTags: jest.fn().mockResolvedValue(new Map()),
      loadFormTags: jest.fn().mockResolvedValue(new Map()),
      syncCalendarTags: jest.fn().mockResolvedValue(undefined),
      syncFormTags: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<TagsService>;

    mockSlugRedirectsService = createMockSlugRedirectsService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarsService,
        { provide: getRepositoryToken(Calendar), useValue: calendarRepository },
        { provide: getRepositoryToken(CalendarMember), useValue: calendarMemberRepository },
        { provide: getRepositoryToken(CalendarForm), useValue: calendarFormRepository },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: OrganizationQuotaService, useValue: mockOrganizationQuotaService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: SlugRedirectsService, useValue: mockSlugRedirectsService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: MediaService, useValue: mockMediaService },
        { provide: ImageService, useValue: mockImageService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: TagsService, useValue: mockTagsService },
      ],
    }).compile();

    service = module.get<CalendarsService>(CalendarsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('toCalendarResponse', () => {
    it('should map calendar entity to response DTO correctly', () => {
      const mockMedia = createMockMedia();
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({
        organization: mockOrg,
        avatar: mockMedia,
      });

      const result = service.toCalendarResponse(
        mockCalendar,
        CalendarRole.OWNER,
        CalendarRole.OWNER,
      );

      expect(result).toEqual({
        id: mockCalendar.id,
        name: mockCalendar.name,
        slug: mockCalendar.slug,
        description: mockCalendar.description,
        color: mockCalendar.color,
        visibility: mockCalendar.visibility,
        isActive: mockCalendar.isActive,
        timezone: mockCalendar.timezone,
        organizationId: mockOrg.id,
        role: CalendarRole.OWNER,
        accessRole: CalendarRole.OWNER,
        tags: [],
        avatar: {
          id: mockMedia.id,
          bucket: mockMedia.bucket,
          key: mockMedia.key,
          originalName: mockMedia.originalName,
          mimeType: mockMedia.mimeType,
          size: mockMedia.size,
          etag: mockMedia.etag,
          url: mockMedia.url,
          createdAt: mockMedia.createdAt,
          updatedAt: mockMedia.updatedAt,
        },
        bufferBeforeMin: mockCalendar.bufferBeforeMin,
        bufferAfterMin: mockCalendar.bufferAfterMin,
        minBookingNoticeMin: mockCalendar.minBookingNoticeMin,
        maxAdvanceBookingDays: mockCalendar.maxAdvanceBookingDays,
        allowCancellation: mockCalendar.allowCancellation,
        cancellationCutoffMin: mockCalendar.cancellationCutoffMin,
        createdAt: mockCalendar.createdAt,
        updatedAt: mockCalendar.updatedAt,
      });
    });

    it('should handle null avatar', () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg, avatar: null });

      const result = service.toCalendarResponse(
        mockCalendar,
        CalendarRole.VIEWER,
        CalendarRole.VIEWER,
      );

      expect(result.avatar).toBeNull();
      expect(result.role).toBe(CalendarRole.VIEWER);
      expect(result.organizationId).toBe(mockOrg.id);
    });
  });

  describe('create', () => {
    const organizationId = 'org-1';
    const userId = 'user-1';
    const createDto = { name: 'Team Meetings' };

    it('should create calendar in transaction with slug, logs audit', async () => {
      const mockCalendar = createMockCalendar({
        name: 'Team Meetings',
        slug: 'team-meetings',
        visibility: CalendarVisibility.PRIVATE,
      });

      calendarRepository.findOne!.mockResolvedValue(null);

      mockQueryRunner.manager.create
        .mockReturnValueOnce(mockCalendar)
        .mockReturnValueOnce({ calendarId: mockCalendar.id, userId, role: CalendarRole.OWNER });
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockCalendar).mockResolvedValueOnce({});

      const result = await service.create(organizationId, userId, createDto);

      expect(result.id).toBe(mockCalendar.id);
      expect(result.name).toBe('Team Meetings');
      expect(result.slug).toBe('team-meetings');
      expect(result.role).toBe(CalendarRole.OWNER);
      expect(result.avatar).toBeNull();
      expect(result.organizationId).toBe(organizationId);

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockQueryRunner.manager.create).toHaveBeenCalledTimes(2);
      expect(mockQueryRunner.manager.save).toHaveBeenCalledTimes(2);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: 'user',
          eventType: 'calendar.created',
          resourceType: 'calendar',
          resourceId: mockCalendar.id,
          resourceName: mockCalendar.name,
          status: 'success',
          metadata: {
            organizationId,
            visibility: mockCalendar.visibility,
          },
        }),
      );
    });

    it('should throw ForbiddenException when quota exceeded', async () => {
      mockOrganizationQuotaService.canAddCalendar.mockResolvedValue(false);

      await expect(service.create(organizationId, userId, createDto)).rejects.toThrow(
        new ForbiddenException('Calendar quota exceeded'),
      );

      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('skips reserved slugs when generating one from the name', async () => {
      const mockCalendar = createMockCalendar({ name: 'G', slug: 'g-1' });
      calendarRepository.findOne!.mockResolvedValue(null);
      mockQueryRunner.manager.create.mockReturnValueOnce(mockCalendar).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockCalendar).mockResolvedValueOnce({});

      await service.create(organizationId, userId, { name: 'G' });

      expect(calendarRepository.findOne).toHaveBeenCalledTimes(1);
      expect(calendarRepository.findOne).toHaveBeenCalledWith({
        where: { organization: { id: organizationId }, slug: 'g-1' },
      });
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        Calendar,
        expect.objectContaining({ slug: 'g-1' }),
      );
    });

    it.each(['g', 'embed', 'confirm', 'cancel'])('rejects the reserved slug %s', async (slug) => {
      await expect(service.create(organizationId, userId, { name: 'Team', slug })).rejects.toThrow(
        new BadRequestException('This slug is reserved'),
      );

      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
    });

    it('should use provided slug when given', async () => {
      const dtoWithSlug = { name: 'Team Meetings', slug: 'custom-slug' };
      const mockCalendar = createMockCalendar({
        name: 'Team Meetings',
        slug: 'custom-slug',
      });

      mockQueryRunner.manager.create.mockReturnValueOnce(mockCalendar).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockCalendar).mockResolvedValueOnce({});

      const result = await service.create(organizationId, userId, dtoWithSlug);

      expect(result.slug).toBe('custom-slug');
      expect(calendarRepository.findOne).not.toHaveBeenCalled();
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        Calendar,
        expect.objectContaining({
          slug: 'custom-slug',
        }),
      );
    });
  });

  describe('findById', () => {
    it('should return calendar with relations', async () => {
      const mockCalendar = createMockCalendar();
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const result = await service.findById(mockCalendar.id);

      expect(result).toEqual(mockCalendar);
      expect(calendarRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockCalendar.id },
        relations: ['organization', 'avatar', 'tags', 'tags.tag'],
      });
    });

    it('should throw NotFoundException when calendar not found', async () => {
      calendarRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Calendar not found'),
      );
    });
  });

  describe('findBySlug', () => {
    it('should return calendar by organization and slug', async () => {
      const mockCalendar = createMockCalendar({ slug: 'team-meetings' });
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const result = await service.findBySlug('org-1', 'team-meetings');

      expect(result).toEqual(mockCalendar);
      expect(calendarRepository.findOne).toHaveBeenCalledWith({
        where: { organization: { id: 'org-1' }, slug: 'team-meetings' },
        relations: ['organization', 'avatar', 'tags', 'tags.tag'],
      });
    });

    it('should throw NotFoundException when calendar not found by slug', async () => {
      calendarRepository.findOne!.mockResolvedValue(null);

      await expect(service.findBySlug('org-1', 'nonexistent')).rejects.toThrow(
        new NotFoundException('Calendar not found'),
      );
    });
  });

  describe('update', () => {
    const userId = 'user-1';
    const mockUser = { id: userId };

    it('rejects changing the slug to a reserved one', async () => {
      const existingCalendar = createMockCalendar({ slug: 'team' });
      const owner = { id: 'cm-1', role: CalendarRole.OWNER, user: mockUser } as CalendarMember;

      await expect(
        service.update(existingCalendar, owner, owner.role, userId, { slug: 'embed' }),
      ).rejects.toThrow(new BadRequestException('This slug is reserved'));

      expect(calendarRepository.update).not.toHaveBeenCalled();
    });

    it('keeps an existing reserved slug when it is sent unchanged', async () => {
      const existingCalendar = createMockCalendar({ name: 'G', slug: 'g' });
      const owner = { id: 'cm-1', role: CalendarRole.OWNER, user: mockUser } as CalendarMember;
      calendarRepository.update!.mockResolvedValue({ affected: 1 });
      calendarRepository.findOne!.mockResolvedValue(
        createMockCalendar({ id: existingCalendar.id, name: 'Gamma', slug: 'g' }),
      );

      await service.update(existingCalendar, owner, owner.role, userId, {
        name: 'Gamma',
        slug: 'g',
      });

      expect(calendarRepository.update).toHaveBeenCalledWith(existingCalendar.id, {
        name: 'Gamma',
        slug: 'g',
      });
    });

    it('should update fields and log audit with changes', async () => {
      const existingCalendar = createMockCalendar({
        name: 'Old Name',
        slug: 'old-slug',
        description: 'Old description',
      });
      const updatedCalendar = createMockCalendar({
        id: existingCalendar.id,
        name: 'New Name',
        slug: 'new-slug',
        description: 'New description',
        organization: existingCalendar.organization,
      });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.update!.mockResolvedValue({ affected: 1 });
      calendarRepository.findOne!.mockResolvedValue(updatedCalendar);

      const result = await service.update(
        existingCalendar,
        mockCalendarMember,
        mockCalendarMember.role,
        userId,
        {
          name: 'New Name',
          slug: 'new-slug',
          description: 'New description',
        },
      );

      expect(result.id).toBe(existingCalendar.id);
      expect(calendarRepository.update).toHaveBeenCalledWith(existingCalendar.id, {
        name: 'New Name',
        slug: 'new-slug',
        description: 'New description',
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: 'user',
          eventType: 'calendar.updated',
          resourceType: 'calendar',
          resourceId: existingCalendar.id,
          resourceName: existingCalendar.name,
          status: 'success',
          changes: {
            name: { old: 'Old Name', new: 'New Name' },
            slug: { old: 'old-slug', new: 'new-slug' },
            description: { old: 'Old description', new: 'New description' },
          },
        }),
      );
      expect(mockSlugRedirectsService.recordSlugChange).toHaveBeenCalledWith(
        {
          segment: SlugRedirectSegment.CALENDAR,
          organizationId: existingCalendar.organization.id,
          calendarId: existingCalendar.id,
        },
        'old-slug',
        'new-slug',
        expect.anything(),
      );
    });

    it('should not record a slug redirect when the slug is unchanged', async () => {
      const existingCalendar = createMockCalendar({ name: 'Old Name', slug: 'same-slug' });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.update!.mockResolvedValue({ affected: 1 });
      calendarRepository.findOne!.mockResolvedValue(existingCalendar);

      await service.update(existingCalendar, mockCalendarMember, mockCalendarMember.role, userId, {
        name: 'New Name',
        slug: 'same-slug',
      });

      expect(mockSlugRedirectsService.recordSlugChange).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when non-owner changes visibility', async () => {
      const existingCalendar = createMockCalendar({
        visibility: CalendarVisibility.PRIVATE,
      });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.EDITOR,
        user: mockUser,
      } as CalendarMember;

      await expect(
        service.update(existingCalendar, mockCalendarMember, mockCalendarMember.role, userId, {
          visibility: CalendarVisibility.ORGANIZATION,
        }),
      ).rejects.toThrow(new ForbiddenException('Only the calendar owner can change visibility'));

      expect(calendarRepository.update).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should allow owner to change visibility', async () => {
      const existingCalendar = createMockCalendar({
        visibility: CalendarVisibility.PRIVATE,
      });
      const updatedCalendar = createMockCalendar({
        id: existingCalendar.id,
        visibility: CalendarVisibility.ORGANIZATION,
        organization: existingCalendar.organization,
      });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.update!.mockResolvedValue({ affected: 1 });
      calendarRepository.findOne!.mockResolvedValue(updatedCalendar);

      const result = await service.update(
        existingCalendar,
        mockCalendarMember,
        mockCalendarMember.role,
        userId,
        {
          visibility: CalendarVisibility.ORGANIZATION,
        },
      );

      expect(result.visibility).toBe(CalendarVisibility.ORGANIZATION);
      expect(calendarRepository.update).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            visibility: {
              old: CalendarVisibility.PRIVATE,
              new: CalendarVisibility.ORGANIZATION,
            },
          },
        }),
      );
    });

    it('should not log audit when there are no actual changes', async () => {
      const existingCalendar = createMockCalendar({
        name: 'Same Name',
        slug: 'same-slug',
      });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.update!.mockResolvedValue({ affected: 1 });
      calendarRepository.findOne!.mockResolvedValue(existingCalendar);

      await service.update(existingCalendar, mockCalendarMember, mockCalendarMember.role, userId, {
        name: 'Same Name',
      });

      expect(calendarRepository.update).toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    const userId = 'user-1';

    it('should delete calendar and log audit', async () => {
      const mockOrg = createMockOrganization();
      const mockCalendar = createMockCalendar({ organization: mockOrg });

      calendarRepository.delete!.mockResolvedValue({ affected: 1 });

      await service.delete(mockCalendar, userId);

      expect(calendarRepository.delete).toHaveBeenCalledWith(mockCalendar.id);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: 'user',
          eventType: 'calendar.deleted',
          resourceType: 'calendar',
          resourceId: mockCalendar.id,
          resourceName: mockCalendar.name,
          status: 'success',
          metadata: { organizationId: mockOrg.id },
        }),
      );
    });
  });

  describe('uploadAvatar', () => {
    const calendarId = 'calendar-1';
    const mockUser = { id: 'user-1' };
    const mockFile = {
      buffer: Buffer.from('test image'),
      originalname: 'avatar.png',
      fieldname: 'avatar',
      encoding: '7bit',
      mimetype: 'image/png',
      size: 1024,
    } as Express.Multer.File;

    it('should process image, upload to storage, and create media', async () => {
      const mockCalendar = createMockCalendar({ id: calendarId, avatar: null });
      const mockMedia = createMockMedia();
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.findOne!.mockResolvedValue(mockCalendar);
      mockMediaService.create.mockResolvedValue(mockMedia);
      calendarRepository.save!.mockImplementation((cal) =>
        Promise.resolve({ ...cal, avatar: mockMedia } as Calendar),
      );

      const result = await service.uploadAvatar(
        calendarId,
        mockCalendarMember,
        mockCalendarMember.role,
        mockFile,
      );

      expect(mockImageService.processSquareImage).toHaveBeenCalledWith(
        mockFile.buffer,
        expect.objectContaining({ outputSize: 512 }),
      );
      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        TEST_STORAGE_BUCKET,
        expect.stringMatching(/^calendars\/calendar-1\/avatar\/\d+\.webp$/),
        expect.any(Buffer),
        expect.objectContaining({ contentType: 'image/webp' }),
      );
      expect(mockMediaService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          bucket: TEST_STORAGE_BUCKET,
          originalName: 'avatar.png',
          mimeType: 'image/webp',
          etag: 'test-etag',
        }),
      );
      expect(result.avatar).toBeDefined();
      expect(mockMediaService.softDelete).not.toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'calendar.avatar_uploaded',
          resourceType: 'calendar',
          resourceId: calendarId,
          status: 'success',
        }),
      );
    });

    it('should replace old avatar when uploading a new one', async () => {
      const oldMedia = createMockMedia({ id: 'old-media' });
      const mockCalendar = createMockCalendar({ id: calendarId, avatar: oldMedia });
      const newMedia = createMockMedia({ id: 'new-media' });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.findOne!.mockResolvedValue(mockCalendar);
      mockMediaService.create.mockResolvedValue(newMedia);
      calendarRepository.save!.mockImplementation((cal) =>
        Promise.resolve({ ...cal, avatar: newMedia } as Calendar),
      );

      await service.uploadAvatar(calendarId, mockCalendarMember, mockCalendarMember.role, mockFile);

      expect(mockMediaService.softDelete).toHaveBeenCalledWith('old-media');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: expect.objectContaining({
            avatarId: { old: 'old-media', new: newMedia.id },
          }),
        }),
      );
    });
  });

  describe('deleteAvatar', () => {
    const calendarId = 'calendar-1';
    const mockUser = { id: 'user-1' };

    it('should remove avatar and soft delete media', async () => {
      const mockMedia = createMockMedia();
      const mockCalendar = createMockCalendar({ id: calendarId, avatar: mockMedia });
      const updatedCalendar = createMockCalendar({ id: calendarId, avatar: null });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.findOne!.mockResolvedValue(mockCalendar);
      calendarRepository.save!.mockResolvedValue(updatedCalendar);

      const result = await service.deleteAvatar(
        calendarId,
        mockCalendarMember,
        mockCalendarMember.role,
      );

      expect(mockMediaService.softDelete).toHaveBeenCalledWith(mockMedia.id);
      expect(result.avatar).toBeNull();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'calendar.avatar_deleted',
          resourceType: 'calendar',
          resourceId: calendarId,
          status: 'success',
          changes: expect.objectContaining({
            avatarId: { old: mockMedia.id, new: null },
          }),
        }),
      );
    });

    it('should throw NotFoundException when calendar has no avatar', async () => {
      const mockCalendar = createMockCalendar({ id: calendarId, avatar: null });
      const mockCalendarMember = {
        id: 'cm-1',
        role: CalendarRole.OWNER,
        user: mockUser,
      } as CalendarMember;

      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      await expect(
        service.deleteAvatar(calendarId, mockCalendarMember, mockCalendarMember.role),
      ).rejects.toThrow(new NotFoundException('Calendar does not have an avatar'));

      expect(mockMediaService.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('findByOrganizationPaginated', () => {
    const organizationId = 'org-1';
    const userId = 'user-1';
    const orgAccess = { isGlobalAdmin: false, orgRole: OrganizationRole.MEMBER };

    const setupPaginatedMocks = () => {
      const mockCalendarQb = createMockQueryBuilder<Calendar>();
      calendarRepository.createQueryBuilder!.mockReturnValue(mockCalendarQb as never);

      return mockCalendarQb;
    };

    it('should use default params with member preview', async () => {
      const mockOrg = createMockOrganization({ id: organizationId });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: mockOrg });
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockCalendar],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockAllMembersQb = createMockQueryBuilder<CalendarMember>();
      mockAllMembersQb.getMany!.mockResolvedValue([
        {
          id: 'cm-1',
          role: CalendarRole.OWNER,
          calendar: { id: 'cal-1' },
          user: { id: 'user-1', firstName: 'John', lastName: 'Doe', avatar: null },
        },
      ]);

      calendarMemberRepository.createQueryBuilder!.mockReturnValueOnce(mockAllMembersQb as never);

      const result = await service.findByOrganizationPaginated(
        organizationId,
        userId,
        orgAccess,
        {},
      );

      expect(paginate).toHaveBeenCalledWith(mockCalendarQb, { page: 1, limit: 20 });
      expect(mockCalendarQb.orderBy).toHaveBeenCalledWith('MIN(gt.position)', 'ASC', 'NULLS FIRST');
      expect(mockCalendarQb.addOrderBy).toHaveBeenCalledWith('calendar.name', 'ASC');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].role).toBe(CalendarRole.OWNER);
      expect(result.items[0].members).toHaveLength(1);
    });

    it('should attach promoted link counts per calendar', async () => {
      const mockOrg = createMockOrganization({ id: organizationId });
      setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [
          createMockCalendar({ id: 'cal-1', organization: mockOrg }),
          createMockCalendar({ id: 'cal-2', organization: mockOrg }),
        ],
        meta: { itemCount: 2, totalItems: 2, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockMembersQb = createMockQueryBuilder<CalendarMember>();
      mockMembersQb.getMany!.mockResolvedValue([]);
      calendarMemberRepository.createQueryBuilder!.mockReturnValueOnce(mockMembersQb as never);

      const mockPromotedQb = createMockQueryBuilder<CalendarForm>();
      mockPromotedQb.getRawMany!.mockResolvedValue([{ calendarId: 'cal-1', count: '2' }]);
      calendarFormRepository.createQueryBuilder!.mockReturnValueOnce(mockPromotedQb as never);

      const result = await service.findByOrganizationPaginated(
        organizationId,
        userId,
        orgAccess,
        {},
      );

      expect(mockPromotedQb.andWhere).toHaveBeenCalledWith('calendarForm.isPromoted = true');
      expect(mockPromotedQb.andWhere).toHaveBeenCalledWith('calendarForm.isActive = true');
      expect(mockPromotedQb.andWhere).toHaveBeenCalledWith('calendar.isActive = true');
      expect(mockPromotedQb.andWhere).toHaveBeenCalledWith('form.isActive = true');
      expect(result.items.map((c) => c.promotedLinkCount)).toEqual([2, 0]);
    });

    it('should apply visibility filter', async () => {
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        visibility: CalendarVisibility.ORGANIZATION,
      });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.visibility = :visibility', {
        visibility: CalendarVisibility.ORGANIZATION,
      });
    });

    it('should apply isActive filter', async () => {
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        isActive: true,
      });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.isActive = :isActive', {
        isActive: true,
      });
    });

    it('should apply role filter', async () => {
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        role: CalendarRole.OWNER,
      });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('cm2."userId" = :userId AND cm2.role = :role'),
        { userId, role: CalendarRole.OWNER },
      );
    });

    it('should apply search filter', async () => {
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        search: 'meetings',
      });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('LOWER(calendar.name) LIKE :search', {
        search: '%meetings%',
      });
    });

    it('should sort by different fields', async () => {
      const mockCalendarQb = setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByOrganizationPaginated(organizationId, userId, orgAccess, {
        sort: CalendarSortField.CREATED_AT,
        order: SortOrder.DESC,
      });

      expect(mockCalendarQb.orderBy).toHaveBeenCalledWith('MIN(gt.position)', 'ASC', 'NULLS FIRST');
      expect(mockCalendarQb.addOrderBy).toHaveBeenCalledWith('calendar.createdAt', 'DESC');
    });

    it('should limit members preview to 5', async () => {
      const mockOrg = createMockOrganization({ id: organizationId });
      const mockCalendar = createMockCalendar({ id: 'cal-1', organization: mockOrg });
      setupPaginatedMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockCalendar],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const sevenMembers = Array.from({ length: 7 }, (_, i) => ({
        id: `cm-${i}`,
        role: i === 0 ? CalendarRole.OWNER : CalendarRole.VIEWER,
        calendar: { id: 'cal-1' },
        user: { id: `user-${i}`, firstName: `User`, lastName: `${i}`, avatar: null },
      }));

      const mockAllMembersQb = createMockQueryBuilder<CalendarMember>();
      mockAllMembersQb.getMany!.mockResolvedValue(sevenMembers);

      calendarMemberRepository.createQueryBuilder!.mockReturnValueOnce(mockAllMembersQb as never);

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
      const mockCalendarQb = createMockQueryBuilder<Calendar>();
      calendarRepository.createQueryBuilder!.mockReturnValue(mockCalendarQb as never);
      return mockCalendarQb;
    };

    it('should return paginated calendars with member counts', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockCalendar = createMockCalendar({
        id: 'cal-1',
        organization: mockOrg,
        avatar: null,
      });
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockCalendar],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockMemberCountQb = createMockQueryBuilder<CalendarMember>();
      (mockMemberCountQb as any).groupBy = jest.fn().mockReturnThis();
      mockMemberCountQb.getRawMany!.mockResolvedValue([{ calendarId: 'cal-1', count: '3' }]);
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockMemberCountQb as never);

      const result = await service.findAllAdmin({});

      expect(paginate).toHaveBeenCalledWith(mockCalendarQb, { page: 1, limit: 20 });
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('cal-1');
      expect(result.items[0].memberCount).toBe(3);
      expect(result.items[0].avatar).toBeNull();
    });

    it('should apply organizationId filter', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ organizationId: 'org-1' });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith(
        'calendar.organizationId = :organizationId',
        { organizationId: 'org-1' },
      );
    });

    it('should apply search filter on name/slug', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ search: 'team' });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith(
        '(LOWER(calendar.name) LIKE :search OR LOWER(calendar.slug) LIKE :search)',
        { search: '%team%' },
      );
    });

    it('should apply visibility filter', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ visibility: CalendarVisibility.PRIVATE });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.visibility = :visibility', {
        visibility: CalendarVisibility.PRIVATE,
      });
    });

    it('should apply isActive filter', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({ isActive: false });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.isActive = :isActive', {
        isActive: false,
      });
    });

    it('should apply date range filters', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const createdFrom = '2024-01-01T00:00:00.000Z';
      const createdTo = '2024-12-31T23:59:59.999Z';

      await service.findAllAdmin({ createdFrom, createdTo });

      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
      expect(mockCalendarQb.andWhere).toHaveBeenCalledWith('calendar.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    });

    it('should sort by name ASC', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({
        sortBy: AdminCalendarSortField.NAME,
        sortOrder: SortOrder.ASC,
      });

      expect(mockCalendarQb.orderBy).toHaveBeenCalledWith('calendar.name', 'ASC');
    });

    it('should use default sort (createdAt DESC)', async () => {
      const mockCalendarQb = setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findAllAdmin({});

      expect(mockCalendarQb.orderBy).toHaveBeenCalledWith('calendar.createdAt', 'DESC');
    });

    it('should handle empty results and skip member count query', async () => {
      setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const result = await service.findAllAdmin({});

      expect(result.items).toHaveLength(0);
      expect(calendarMemberRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should map calendar with avatar', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1' });
      const mockAvatar = createMockMedia({ id: 'media-1' });
      const mockCalendar = createMockCalendar({
        id: 'cal-1',
        organization: mockOrg,
        avatar: mockAvatar,
      });
      setupAdminMocks();

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockCalendar],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
      });

      const mockMemberCountQb = createMockQueryBuilder<CalendarMember>();
      (mockMemberCountQb as any).groupBy = jest.fn().mockReturnThis();
      mockMemberCountQb.getRawMany!.mockResolvedValue([]);
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockMemberCountQb as never);

      const result = await service.findAllAdmin({});

      expect(result.items[0].avatar).toBeDefined();
      expect(result.items[0].avatar!.id).toBe('media-1');
      expect(result.items[0].memberCount).toBe(0);
    });
  });
});
