import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import {
  createMockQueryRunner,
  createMockSlugRedirectsService,
  type MockQueryRunner,
} from '../../../test/mocks';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { createMockUser, resetUserFactory } from '../../../test/factories/user.factory';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarMember } from '../../calendars/entities/calendar-member.entity';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import { StorageService } from '../../../storage/storage.service';
import { BulkRowStatus } from '../interfaces/bulk.interfaces';
import { MemberResolverService } from '../services/member-resolver.service';
import { CalendarsImportProcessor } from './calendars-import.processor';

describe('CalendarsImportProcessor', () => {
  let processor: CalendarsImportProcessor;
  let mockMemberResolver: jest.Mocked<
    Pick<MemberResolverService, 'resolve' | 'resolveMultiple' | 'resolveAllMembers'>
  >;
  let mockQuotaService: jest.Mocked<Pick<OrganizationQuotaService, 'canAddCalendar'>>;
  let mockStorageService: jest.Mocked<Pick<StorageService, 'uploadFile'>>;
  let queryRunner: MockQueryRunner;

  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;
  const ownerUser = createMockUser({ id: 'owner-user-1', email: 'owner@test.com' });
  const ownerMembership = { id: 'mem-1', user: ownerUser, role: 'member' };
  const resolvedOwner = { user: ownerUser, membership: ownerMembership };

  beforeEach(async () => {
    resetUserFactory();

    mockMemberResolver = {
      resolve: jest.fn().mockResolvedValue(resolvedOwner),
      resolveMultiple: jest.fn().mockResolvedValue([]),
      resolveAllMembers: jest.fn().mockResolvedValue([]),
    };

    mockQuotaService = {
      canAddCalendar: jest.fn().mockResolvedValue(true),
    };

    mockStorageService = {
      uploadFile: jest.fn().mockResolvedValue({ etag: 'test-etag' }),
    };

    const mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: 'test-bucket' }),
    };

    queryRunner = createMockQueryRunner();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarsImportProcessor,
        { provide: MemberResolverService, useValue: mockMemberResolver },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: SlugRedirectsService, useValue: createMockSlugRedirectsService() },
      ],
    }).compile();

    processor = module.get<CalendarsImportProcessor>(CalendarsImportProcessor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validation phase', () => {
    it('should throw when name is missing', async () => {
      const rows = [{ name: '', owner: 'owner@test.com' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when name exceeds 100 characters', async () => {
      const rows = [{ name: 'a'.repeat(101), owner: 'owner@test.com' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when owner is missing', async () => {
      const rows = [{ name: 'Calendar', owner: '' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid hex color format', async () => {
      const rows = [{ name: 'Calendar', owner: 'owner@test.com', color: 'red' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid visibility value', async () => {
      const rows = [{ name: 'Calendar', owner: 'owner@test.com', visibility: 'secret' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for duplicate slugs in CSV', async () => {
      const rows = [
        { name: 'Cal A', owner: 'owner@test.com', slug: 'my-cal' },
        { name: 'Cal B', owner: 'owner@test.com', slug: 'my-cal' },
      ];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when owner cannot be resolved', async () => {
      const rows = [{ name: 'Calendar', owner: 'unknown@test.com' }];

      mockMemberResolver.resolve.mockRejectedValue(
        new BadRequestException('Row 2 owner: user "unknown@test.com" not found'),
      );

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept "all" as viewers value without error', async () => {
      const rows = [{ name: 'Calendar', owner: 'owner@test.com', viewers: 'all' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(mockMemberResolver.resolveMultiple).not.toHaveBeenCalledWith(
        'all',
        expect.anything(),
        expect.anything(),
      );
    });

    it('should collect all errors before throwing', async () => {
      const rows = [{ name: '', owner: '', color: 'invalid' }];

      mockMemberResolver.resolve.mockRejectedValue(new BadRequestException('owner required'));

      try {
        await processor.process(rows, organization, false, false, queryRunner as never);
        fail('Expected BadRequestException');
      } catch (e) {
        const error = e as BadRequestException;
        const response = error.getResponse() as string[];
        const messages = Array.isArray(response)
          ? response
          : (response as { message: string[] }).message;
        expect(messages.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe('quota check', () => {
    it('should throw when calendar quota is exceeded', async () => {
      const rows = [{ name: 'New Cal', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);
      mockQuotaService.canAddCalendar.mockResolvedValue(false);

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow('quota exceeded');
    });

    it('should not count existing slugs toward new calendar count', async () => {
      const rows = [
        { name: 'Existing Cal', owner: 'owner@test.com', slug: 'existing' },
        { name: 'New Cal', owner: 'owner@test.com' },
      ];

      // First findOne for quota check: existing slug found, new slug not found
      queryRunner.manager.findOne
        .mockResolvedValueOnce({ id: 'cal-1', slug: 'existing', members: [] }) // quota check: existing slug
        .mockResolvedValueOnce({ id: 'cal-1', slug: 'existing', members: [] }) // process: existing
        .mockResolvedValueOnce(null); // process: new

      await processor.process(rows, organization, true, false, queryRunner as never);

      expect(mockQuotaService.canAddCalendar).toHaveBeenCalled();
    });
  });

  describe('execution phase', () => {
    it('should create new calendar with owner member', async () => {
      const rows = [{ name: 'New Cal', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(queryRunner.manager.save).toHaveBeenCalledWith(
        Calendar,
        expect.objectContaining({ name: 'New Cal' }),
      );
      expect(queryRunner.manager.save).toHaveBeenCalledWith(
        CalendarMember,
        expect.objectContaining({ role: CalendarRole.OWNER }),
      );
    });

    it('should generate slug from name when slug column is empty', async () => {
      const rows = [{ name: 'My Test Calendar', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      await processor.process(rows, organization, false, false, queryRunner as never);

      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        Calendar,
        expect.objectContaining({ slug: 'my-test-calendar' }),
      );
    });

    it('should skip existing calendar when upsert=false', async () => {
      const rows = [{ name: 'Existing', owner: 'owner@test.com', slug: 'existing' }];

      queryRunner.manager.findOne
        .mockResolvedValueOnce(null) // quota check
        .mockResolvedValueOnce({ id: 'cal-1', slug: 'existing', members: [] }); // process

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
      expect(results[0].reason).toContain('already exists');
    });

    it('should update existing calendar fields when upsert=true', async () => {
      const rows = [
        {
          name: 'Updated Name',
          owner: 'owner@test.com',
          slug: 'existing',
          color: '#FF0000',
        },
      ];

      const existingCalendar = {
        id: 'cal-1',
        slug: 'existing',
        description: 'old desc',
        color: '#000000',
        timezone: 'UTC',
        visibility: 'private',
        isActive: true,
        members: [{ id: 'cm-1', user: ownerUser, role: CalendarRole.OWNER }],
      };

      queryRunner.manager.findOne
        .mockResolvedValueOnce(existingCalendar) // quota check
        .mockResolvedValueOnce(existingCalendar); // process

      const results = await processor.process(
        rows,
        organization,
        true,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.UPDATED);
      expect(queryRunner.manager.update).toHaveBeenCalledWith(
        Calendar,
        'cal-1',
        expect.objectContaining({ name: 'Updated Name', color: '#FF0000' }),
      );
    });

    it('should handle dry-run: return expected statuses without DB writes', async () => {
      const rows = [{ name: 'New Cal', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        false,
        true,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(queryRunner.manager.save).not.toHaveBeenCalled();
    });

    it('should add editors skipping the owner on create', async () => {
      const editorUser = createMockUser({ id: 'editor-1', email: 'editor@test.com' });
      const resolvedEditor = { user: editorUser, membership: { id: 'mem-2' } };

      const rows = [{ name: 'Cal', owner: 'owner@test.com', editors: 'editor@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);
      mockMemberResolver.resolveMultiple.mockResolvedValue([resolvedEditor] as never);

      await processor.process(rows, organization, false, false, queryRunner as never);

      expect(queryRunner.manager.save).toHaveBeenCalledWith(
        CalendarMember,
        expect.objectContaining({ user: editorUser, role: CalendarRole.EDITOR }),
      );
    });
  });
});
