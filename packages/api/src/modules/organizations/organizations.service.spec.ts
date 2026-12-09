import { ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockOrganization,
  resetOrganizationFactory,
  createMockMedia,
  resetMediaFactory,
  createMockMembership,
  resetMembershipFactory,
} from '../../test/factories';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { MembershipsService } from '../memberships/memberships.service';
import { Organization } from './entities/organization.entity';
import { OrganizationsService } from './organizations.service';
import { OrganizationQuotaService } from './services/organization-quota.service';
import { AdminOrganizationSortField } from './dto/admin-organization-query.dto';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';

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

describe('OrganizationsService', () => {
  let mockSlugRedirectsService: MockSlugRedirectsService;
  let service: OrganizationsService;
  let organizationRepository: MockRepository<Organization>;
  let mockMembershipsService: jest.Mocked<MembershipsService>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockMediaService: jest.Mocked<MediaService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockImageService: jest.Mocked<ImageService>;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockQuotaService: jest.Mocked<OrganizationQuotaService>;

  let mockQueryRunner: {
    connect: jest.Mock;
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    release: jest.Mock;
    manager: {
      create: jest.Mock;
      save: jest.Mock;
      delete: jest.Mock;
      softDelete: jest.Mock;
    };
  };

  beforeEach(async () => {
    resetOrganizationFactory();
    resetMediaFactory();
    resetMembershipFactory();

    organizationRepository = createMockRepository<Organization>();

    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        create: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
        softDelete: jest.fn(),
      },
    };

    organizationRepository.manager = {
      ...(organizationRepository.manager as object),
      connection: {
        createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
      },
      query: jest.fn(),
    } as any;

    mockMembershipsService = {
      findByUser: jest.fn().mockResolvedValue([]),
      findByUserPaginated: jest.fn(),
    } as unknown as jest.Mocked<MembershipsService>;
    mockStorageService = {
      ensureBucket: jest.fn().mockResolvedValue(undefined),
      uploadFile: jest.fn().mockResolvedValue({ etag: 'test-etag' }),
      delete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<StorageService>;
    mockMediaService = {
      create: jest.fn(),
      hardDelete: jest.fn().mockResolvedValue(undefined),
      getUrl: jest.fn().mockReturnValue('http://localhost:3000/test-url'),
      softDelete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MediaService>;
    mockAuditService = {
      log: jest.fn(),
      logSync: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;
    mockImageService = {
      processSquareImage: jest.fn().mockResolvedValue({
        buffer: Buffer.from('processed-image'),
        mimeType: 'image/webp',
        extension: 'webp',
      }),
    } as unknown as jest.Mocked<ImageService>;
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: TEST_STORAGE_BUCKET }),
    } as unknown as jest.Mocked<ConfigService>;
    mockQuotaService = {
      getQuota: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    mockSlugRedirectsService = createMockSlugRedirectsService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizationsService,
        { provide: getRepositoryToken(Organization), useValue: organizationRepository },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: MediaService, useValue: mockMediaService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: SlugRedirectsService, useValue: mockSlugRedirectsService },
        { provide: ImageService, useValue: mockImageService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
      ],
    }).compile();

    service = module.get<OrganizationsService>(OrganizationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const userId = 'user-1';
    const createDto = { name: 'Acme Corp' };

    it('should create organization in transaction with slug, owner membership, and audit log', async () => {
      const mockOrg = createMockOrganization({ name: 'Acme Corp', slug: 'acme-corp' });

      organizationRepository.findOne!.mockResolvedValue(null);

      mockQueryRunner.manager.create
        .mockReturnValueOnce(mockOrg)
        .mockReturnValueOnce({ organizationId: mockOrg.id, userId, role: 'owner' });
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockOrg).mockResolvedValueOnce({});

      const result = await service.create(userId, createDto);

      expect(result).toEqual(mockOrg);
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
          eventType: 'organization.created',
          resourceType: 'organization',
          resourceId: mockOrg.id,
          resourceName: mockOrg.name,
          status: 'success',
          metadata: { slug: mockOrg.slug },
        }),
      );
    });

    it('should generate a slug from the organization name', async () => {
      const mockOrg = createMockOrganization({ name: 'Acme Corp', slug: 'acme-corp' });

      organizationRepository.findOne!.mockResolvedValue(null);
      mockQueryRunner.manager.create.mockReturnValueOnce(mockOrg).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockOrg).mockResolvedValueOnce({});

      await service.create(userId, createDto);

      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          name: 'Acme Corp',
          slug: 'acme-corp',
        }),
      );
    });

    it('should generate incremented slug when base slug is taken', async () => {
      const existingOrg = createMockOrganization({ slug: 'acme-corp' });
      const mockOrg = createMockOrganization({ name: 'Acme Corp', slug: 'acme-corp-1' });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(null);

      mockQueryRunner.manager.create.mockReturnValueOnce(mockOrg).mockReturnValueOnce({});
      mockQueryRunner.manager.save.mockResolvedValueOnce(mockOrg).mockResolvedValueOnce({});

      await service.create(userId, createDto);

      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          slug: 'acme-corp-1',
        }),
      );
    });

    it('should rollback transaction and rethrow on error', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);
      mockQueryRunner.manager.create.mockReturnValue({});
      mockQueryRunner.manager.save.mockRejectedValue(new Error('DB error'));

      await expect(service.create(userId, createDto)).rejects.toThrow('DB error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return organization when found', async () => {
      const mockOrg = createMockOrganization();
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      const result = await service.findById('org-1');

      expect(result).toEqual(mockOrg);
      expect(organizationRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'org-1' },
      });
    });

    it('should throw NotFoundException when organization not found', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Organization not found'),
      );
    });
  });

  describe('update', () => {
    const actorId = 'user-1';

    it('should update fields and log audit with changes', async () => {
      const existingOrg = createMockOrganization({ name: 'Old Name', slug: 'old-name' });
      const updatedOrg = createMockOrganization({
        id: existingOrg.id,
        name: 'New Name',
        slug: 'new-slug',
      });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(updatedOrg);
      organizationRepository.update!.mockResolvedValue({ affected: 1 });

      const result = await service.update(
        existingOrg.id,
        { name: 'New Name', slug: 'new-slug' },
        actorId,
      );

      expect(result).toEqual(updatedOrg);
      expect(organizationRepository.update).toHaveBeenCalledWith(existingOrg.id, {
        name: 'New Name',
        slug: 'new-slug',
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId,
          actorType: 'user',
          eventType: 'organization.updated',
          resourceType: 'organization',
          resourceId: existingOrg.id,
          status: 'success',
          changes: {
            name: { old: 'Old Name', new: 'New Name' },
            slug: { old: 'old-name', new: 'new-slug' },
          },
        }),
      );
      expect(mockSlugRedirectsService.recordSlugChange).toHaveBeenCalledWith(
        { segment: SlugRedirectSegment.ORGANIZATION, organizationId: existingOrg.id },
        'old-name',
        'new-slug',
        expect.anything(),
      );
    });

    it('should throw ConflictException when slug is already taken by another organization', async () => {
      const existingOrg = createMockOrganization({ slug: 'old-slug' });
      const conflictingOrg = createMockOrganization({ slug: 'taken-slug' });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(conflictingOrg);

      await expect(service.update(existingOrg.id, { slug: 'taken-slug' }, actorId)).rejects.toThrow(
        new ConflictException('An organization with this slug already exists'),
      );

      expect(organizationRepository.update).not.toHaveBeenCalled();
      expect(mockSlugRedirectsService.recordSlugChange).not.toHaveBeenCalled();
    });

    it('should allow updating when slug is the same as current', async () => {
      const existingOrg = createMockOrganization({ slug: 'same-slug' });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(existingOrg);
      organizationRepository.update!.mockResolvedValue({ affected: 1 });

      await service.update(existingOrg.id, { slug: 'same-slug' }, actorId);

      expect(organizationRepository.findOne).toHaveBeenCalledTimes(2);
      expect(organizationRepository.update).toHaveBeenCalled();
    });

    it('should not log audit when there are no actual changes', async () => {
      const existingOrg = createMockOrganization({ name: 'Same Name', slug: 'same-slug' });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(existingOrg);
      organizationRepository.update!.mockResolvedValue({ affected: 1 });

      await service.update(existingOrg.id, { name: 'Same Name' }, actorId);

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should update only name and log only name change', async () => {
      const existingOrg = createMockOrganization({ name: 'Old Name', slug: 'old-slug' });
      const updatedOrg = createMockOrganization({
        id: existingOrg.id,
        name: 'New Name',
        slug: 'old-slug',
      });

      organizationRepository
        .findOne!.mockResolvedValueOnce(existingOrg)
        .mockResolvedValueOnce(updatedOrg);
      organizationRepository.update!.mockResolvedValue({ affected: 1 });

      await service.update(existingOrg.id, { name: 'New Name' }, actorId);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            name: { old: 'Old Name', new: 'New Name' },
          },
        }),
      );
    });
  });

  describe('delete', () => {
    const actorId = 'user-1';

    it('should perform cascading deletes in transaction and log audit', async () => {
      const mockOrg = createMockOrganization();
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      mockQueryRunner.manager.delete.mockResolvedValue({ affected: 1 });
      mockQueryRunner.manager.softDelete.mockResolvedValue({ affected: 1 });

      await service.delete(mockOrg.id, actorId);

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();

      expect(mockQueryRunner.manager.delete).toHaveBeenCalledTimes(2);

      expect(mockQueryRunner.manager.softDelete).toHaveBeenCalledTimes(3);

      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId,
          actorType: 'user',
          eventType: 'organization.deleted',
          resourceType: 'organization',
          resourceId: mockOrg.id,
          resourceName: mockOrg.name,
          status: 'success',
        }),
      );
    });

    it('should rollback transaction and rethrow on error', async () => {
      const mockOrg = createMockOrganization();
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      mockQueryRunner.manager.delete.mockRejectedValue(new Error('DB error'));

      await expect(service.delete(mockOrg.id, actorId)).rejects.toThrow('DB error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when organization does not exist', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);

      await expect(service.delete('nonexistent', actorId)).rejects.toThrow(
        new NotFoundException('Organization not found'),
      );
    });
  });

  describe('uploadLogo', () => {
    const mockFile = {
      buffer: Buffer.from('test image'),
      originalname: 'logo.png',
      fieldname: 'logo',
      encoding: '7bit',
      mimetype: 'image/png',
      size: 1024,
    } as Express.Multer.File;

    it('should process image, upload to storage, and create media', async () => {
      const mockOrg = createMockOrganization({ logo: null });
      const mockMedia = createMockMedia();

      organizationRepository.findOne!.mockResolvedValue(mockOrg);
      mockMediaService.create.mockResolvedValue(mockMedia);
      organizationRepository.save!.mockImplementation((org) =>
        Promise.resolve({ ...org, logo: mockMedia } as Organization),
      );

      const result = await service.uploadLogo(mockOrg.id, mockFile);

      expect(mockImageService.processSquareImage).toHaveBeenCalledWith(
        mockFile.buffer,
        expect.objectContaining({ outputSize: 256 }),
      );
      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        TEST_STORAGE_BUCKET,
        expect.stringMatching(/^organizations\/org-\d+\/logo\/\d+\.webp$/),
        expect.any(Buffer),
        expect.objectContaining({ contentType: 'image/webp' }),
      );
      expect(mockMediaService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          bucket: TEST_STORAGE_BUCKET,
          originalName: 'logo.png',
          mimeType: 'image/webp',
          etag: 'test-etag',
        }),
      );
      expect(result.logo).toEqual(mockMedia);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'organization.logo_uploaded',
          resourceType: 'organization',
          status: 'success',
        }),
      );
    });

    it('should replace old logo when uploading a new one', async () => {
      const oldMedia = createMockMedia({ id: 'old-media' });
      const mockOrg = createMockOrganization({ logo: oldMedia });
      const newMedia = createMockMedia({ id: 'new-media' });

      organizationRepository.findOne!.mockResolvedValue(mockOrg);
      mockMediaService.create.mockResolvedValue(newMedia);
      organizationRepository.save!.mockImplementation((org) =>
        Promise.resolve({ ...org, logo: newMedia } as Organization),
      );

      await service.uploadLogo(mockOrg.id, mockFile);

      expect(mockMediaService.softDelete).toHaveBeenCalledWith('old-media');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: expect.objectContaining({
            logoId: { old: 'old-media', new: newMedia.id },
          }),
        }),
      );
    });

    it('should not soft delete old logo when there is none', async () => {
      const mockOrg = createMockOrganization({ logo: null });
      const mockMedia = createMockMedia();

      organizationRepository.findOne!.mockResolvedValue(mockOrg);
      mockMediaService.create.mockResolvedValue(mockMedia);
      organizationRepository.save!.mockImplementation((org) =>
        Promise.resolve({ ...org, logo: mockMedia } as Organization),
      );

      await service.uploadLogo(mockOrg.id, mockFile);

      expect(mockMediaService.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('deleteLogo', () => {
    it('should remove logo and soft delete media', async () => {
      const mockMedia = createMockMedia();
      const mockOrg = createMockOrganization({ logo: mockMedia });
      const updatedOrg = createMockOrganization({ id: mockOrg.id, logo: null });

      organizationRepository.findOne!.mockResolvedValue(mockOrg);
      organizationRepository.save!.mockResolvedValue(updatedOrg);

      const result = await service.deleteLogo(mockOrg.id);

      expect(mockMediaService.softDelete).toHaveBeenCalledWith(mockMedia.id);
      expect(result.logo).toBeNull();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'organization.logo_deleted',
          resourceType: 'organization',
          status: 'success',
          changes: expect.objectContaining({
            logoId: { old: mockMedia.id, new: null },
          }),
        }),
      );
    });

    it('should throw NotFoundException when organization has no logo', async () => {
      const mockOrg = createMockOrganization({ logo: null });
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      await expect(service.deleteLogo(mockOrg.id)).rejects.toThrow(
        new NotFoundException('Organization does not have a logo'),
      );

      expect(mockMediaService.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('getOrganizationStats', () => {
    it('should return counts from subqueries', async () => {
      const mockOrg = createMockOrganization();
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      mockQueryBuilder.getRawOne!.mockResolvedValue({
        memberCount: '5',
        calendarCount: '3',
        formCount: '2',
        appointmentCount: '150',
      });
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.getOrganizationStats(mockOrg.id);

      expect(result).toEqual({
        memberCount: 5,
        calendarCount: 3,
        formCount: 2,
        appointmentCount: 150,
      });
    });

    it('should return zeros when stats are null', async () => {
      const mockOrg = createMockOrganization();
      organizationRepository.findOne!.mockResolvedValue(mockOrg);

      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      mockQueryBuilder.getRawOne!.mockResolvedValue({
        memberCount: null,
        calendarCount: null,
        formCount: null,
        appointmentCount: null,
      });
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.getOrganizationStats(mockOrg.id);

      expect(result).toEqual({
        memberCount: 0,
        calendarCount: 0,
        formCount: 0,
        appointmentCount: 0,
      });
    });

    it('should throw NotFoundException when organization does not exist', async () => {
      organizationRepository.findOne!.mockResolvedValue(null);

      await expect(service.getOrganizationStats('nonexistent')).rejects.toThrow(
        new NotFoundException('Organization not found'),
      );
    });
  });

  describe('findUserOrganizationsPaginated', () => {
    it('should delegate to membershipsService with default params and map results', async () => {
      const mockOrg = createMockOrganization({ id: 'org-1', name: 'Test Org' });
      const mockMembership = createMockMembership({
        organization: mockOrg,
        role: OrganizationRole.OWNER,
      });

      mockMembershipsService.findByUserPaginated.mockResolvedValue({
        items: [mockMembership],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
        links: {},
      });

      const result = await service.findUserOrganizationsPaginated('user-1', {});

      expect(mockMembershipsService.findByUserPaginated).toHaveBeenCalledWith('user-1', {});
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('org-1');
      expect(result.items[0].role).toBe(OrganizationRole.OWNER);
    });

    it('should apply search filter through membershipsService', async () => {
      mockMembershipsService.findByUserPaginated.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      await service.findUserOrganizationsPaginated('user-1', { search: 'acme' });

      expect(mockMembershipsService.findByUserPaginated).toHaveBeenCalledWith('user-1', {
        search: 'acme',
      });
    });

    it('should pass sorting params through to membershipsService', async () => {
      mockMembershipsService.findByUserPaginated.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      const query = { sort: 'created_at' as any, order: SortOrder.DESC };
      await service.findUserOrganizationsPaginated('user-1', query);

      expect(mockMembershipsService.findByUserPaginated).toHaveBeenCalledWith('user-1', query);
    });
  });

  describe('findAllPaginated', () => {
    it('should use default params (page=1, limit=20, sort by createdAt DESC)', async () => {
      const mockOrg = createMockOrganization();
      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      (paginate as jest.Mock).mockResolvedValue({
        items: [mockOrg],
        meta: { itemCount: 1, totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1 },
        links: {},
      });

      const result = await service.findAllPaginated({});

      expect(paginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('organization.createdAt', 'DESC');
      expect(result.items).toHaveLength(1);
    });

    it('should apply search filter on name and slug', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      await service.findAllPaginated({ search: 'acme' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(organization.name) LIKE :search OR LOWER(organization.slug) LIKE :search)',
        { search: '%acme%' },
      );
    });

    it('should apply hasQuota filter', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      await service.findAllPaginated({ hasQuota: true });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('quota.id IS NOT NULL');
    });

    it('should sort by name ASC', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      await service.findAllPaginated({
        sortBy: AdminOrganizationSortField.NAME,
        sortOrder: SortOrder.ASC,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('organization.name', 'ASC');
    });

    it('should return empty results', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Organization>();
      organizationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      });

      const result = await service.findAllPaginated({});

      expect(result.items).toHaveLength(0);
      expect(result.meta.totalItems).toBe(0);
    });
  });
});
