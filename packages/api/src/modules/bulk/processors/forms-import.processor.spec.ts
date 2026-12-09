import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { FormRole } from '../../../common/enums/form-role.enum';
import {
  createMockQueryRunner,
  createMockSlugRedirectsService,
  type MockQueryRunner,
} from '../../../test/mocks';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { createMockUser, resetUserFactory } from '../../../test/factories/user.factory';
import { Form } from '../../forms/entities/form.entity';
import { FormMember } from '../../forms/entities/form-member.entity';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import { BulkRowStatus } from '../interfaces/bulk.interfaces';
import { MemberResolverService } from '../services/member-resolver.service';
import { FormsImportProcessor } from './forms-import.processor';

describe('FormsImportProcessor', () => {
  let processor: FormsImportProcessor;
  let mockMemberResolver: jest.Mocked<
    Pick<MemberResolverService, 'resolve' | 'resolveMultiple' | 'resolveAllMembers'>
  >;
  let mockQuotaService: jest.Mocked<Pick<OrganizationQuotaService, 'canAddForm'>>;
  let queryRunner: MockQueryRunner;

  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;
  const ownerUser = createMockUser({ id: 'owner-user-1', email: 'owner@test.com' });
  const resolvedOwner = { user: ownerUser, membership: { id: 'mem-1' } };

  beforeEach(async () => {
    resetUserFactory();

    mockMemberResolver = {
      resolve: jest.fn().mockResolvedValue(resolvedOwner),
      resolveMultiple: jest.fn().mockResolvedValue([]),
      resolveAllMembers: jest.fn().mockResolvedValue([]),
    };

    mockQuotaService = {
      canAddForm: jest.fn().mockResolvedValue(true),
    };

    queryRunner = createMockQueryRunner();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormsImportProcessor,
        { provide: MemberResolverService, useValue: mockMemberResolver },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
        { provide: SlugRedirectsService, useValue: createMockSlugRedirectsService() },
      ],
    }).compile();

    processor = module.get<FormsImportProcessor>(FormsImportProcessor);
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
      const rows = [{ name: 'Form', owner: '' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid hex color', async () => {
      const rows = [{ name: 'Form', owner: 'owner@test.com', color: 'blue' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid visibility value', async () => {
      const rows = [{ name: 'Form', owner: 'owner@test.com', visibility: 'hidden' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for duplicate slugs in CSV', async () => {
      const rows = [
        { name: 'Form A', owner: 'owner@test.com', slug: 'my-form' },
        { name: 'Form B', owner: 'owner@test.com', slug: 'my-form' },
      ];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid JSON in schema column', async () => {
      const rows = [{ name: 'Form', owner: 'owner@test.com', schema: '{invalid json' }];

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept valid JSON in schema column without error', async () => {
      const rows = [{ name: 'Form', owner: 'owner@test.com', schema: '{"type":"object"}' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
    });
  });

  describe('quota check', () => {
    it('should throw when form quota is exceeded', async () => {
      const rows = [{ name: 'New Form', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);
      mockQuotaService.canAddForm.mockResolvedValue(false);

      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows as never, organization, false, false, queryRunner as never),
      ).rejects.toThrow('quota exceeded');
    });
  });

  describe('execution phase', () => {
    it('should create new form with parsed schema', async () => {
      const schema = { type: 'object', properties: { name: { type: 'string' } } };
      const rows = [{ name: 'New Form', owner: 'owner@test.com', schema: JSON.stringify(schema) }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        Form,
        expect.objectContaining({ schema }),
      );
      expect(queryRunner.manager.save).toHaveBeenCalledWith(
        FormMember,
        expect.objectContaining({ role: FormRole.OWNER }),
      );
    });

    it('should update existing form including schema on upsert', async () => {
      const rows = [
        {
          name: 'Updated Form',
          owner: 'owner@test.com',
          slug: 'existing',
          schema: '{"type":"string"}',
        },
      ];

      const existingForm = {
        id: 'form-1',
        slug: 'existing',
        description: 'old',
        color: '#000',
        visibility: 'private',
        isActive: true,
        members: [{ id: 'fm-1', user: ownerUser, role: FormRole.OWNER }],
      };

      const mockQb = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined),
      };

      queryRunner.manager.findOne
        .mockResolvedValueOnce(existingForm) // quota check
        .mockResolvedValueOnce(existingForm); // process
      queryRunner.manager.createQueryBuilder.mockReturnValue(mockQb);

      const results = await processor.process(
        rows,
        organization,
        true,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.UPDATED);
      expect(mockQb.set).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Updated Form', schema: { type: 'string' } }),
      );
    });

    it('should skip existing form when upsert=false', async () => {
      const rows = [{ name: 'Existing', owner: 'owner@test.com', slug: 'existing' }];

      queryRunner.manager.findOne
        .mockResolvedValueOnce(null) // quota check
        .mockResolvedValueOnce({ id: 'form-1', slug: 'existing', members: [] }); // process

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

    it('should handle dry-run correctly', async () => {
      const rows = [{ name: 'New Form', owner: 'owner@test.com' }];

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

    it('should generate slug from name when slug is empty', async () => {
      const rows = [{ name: 'My Test Form', owner: 'owner@test.com' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      await processor.process(rows, organization, false, false, queryRunner as never);

      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        Form,
        expect.objectContaining({ slug: 'my-test-form' }),
      );
    });
  });
});
