import { BadRequestException, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { createMockQueryRunner, type MockQueryRunner } from '../../../test/mocks';
import { InvitationsService } from '../../invitations/invitations.service';
import { MembershipsService } from '../../memberships/memberships.service';
import { Organization } from '../../organizations/entities/organization.entity';
import { BulkRowStatus } from '../interfaces/bulk.interfaces';
import { InvitationsImportProcessor } from './invitations-import.processor';

jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

describe('InvitationsImportProcessor', () => {
  let processor: InvitationsImportProcessor;
  let mockInvitationsService: jest.Mocked<Pick<InvitationsService, 'create'>>;
  let mockMembershipsService: jest.Mocked<Pick<MembershipsService, 'findByOrganizationAndEmail'>>;
  let queryRunner: MockQueryRunner;

  const organization = {
    id: 'org-1',
    name: 'Test Org',
    slug: 'test-org',
  } as unknown as Organization;
  const inviterId = 'user-1';

  beforeEach(async () => {
    mockInvitationsService = {
      create: jest.fn().mockResolvedValue({ id: 'inv-new' }),
    };

    mockMembershipsService = {
      findByOrganizationAndEmail: jest.fn().mockResolvedValue(null),
    };

    queryRunner = createMockQueryRunner();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsImportProcessor,
        { provide: InvitationsService, useValue: mockInvitationsService },
        { provide: MembershipsService, useValue: mockMembershipsService },
      ],
    }).compile();

    processor = module.get<InvitationsImportProcessor>(InvitationsImportProcessor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validation phase', () => {
    it('should throw BadRequestException when email is missing', async () => {
      const rows = [{ email: '', role: 'member' }];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid email format', async () => {
      const rows = [{ email: 'not-an-email', role: 'member' }];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for duplicate emails in CSV', async () => {
      const rows = [
        { email: 'a@test.com', role: 'member' },
        { email: 'a@test.com', role: 'admin' },
      ];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid role', async () => {
      const rows = [{ email: 'a@test.com', role: 'superadmin' }];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject role "owner" when allowOwner is false', async () => {
      const rows = [{ email: 'a@test.com', role: 'owner' }];

      try {
        await processor.process(rows, organization, inviterId, false, false, queryRunner as never);
        fail('Expected BadRequestException');
      } catch (e) {
        const response = (e as BadRequestException).getResponse() as { message: string[] };
        const messages = Array.isArray(response) ? response : response.message;
        expect(messages[0]).toContain('invalid role "owner"');
      }
    });

    it('should accept role "owner" when allowOwner is true', async () => {
      const rows = [{ email: 'owner@test.com', role: 'owner' }];

      mockMembershipsService.findByOrganizationAndEmail.mockResolvedValue({
        id: 'mem-1',
        role: OrganizationRole.OWNER,
      } as never);

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
        true,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
      expect(results[0].reason).toContain('owner');
    });

    it('should collect all validation errors before throwing', async () => {
      const rows = [
        { email: '', role: 'member' },
        { email: 'bad-email', role: 'member' },
        { email: 'a@test.com', role: 'invalid' },
      ];

      try {
        await processor.process(rows, organization, inviterId, false, false, queryRunner as never);
        fail('Expected BadRequestException');
      } catch (e) {
        const error = e as BadRequestException;
        const response = error.getResponse() as { message: string[] };
        const messages = Array.isArray(response) ? response : response.message;
        expect(messages.length).toBeGreaterThanOrEqual(3);
      }
    });
  });

  describe('execution phase', () => {
    it('should skip rows where user is already an org member', async () => {
      const rows = [{ email: 'existing@test.com', role: 'member' }];

      mockMembershipsService.findByOrganizationAndEmail.mockResolvedValue({
        id: 'mem-1',
        role: OrganizationRole.MEMBER,
      } as never);

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
      expect(results[0].reason).toBe('Already a member of this organization');
    });

    it('should skip org owner with specific reason', async () => {
      const rows = [{ email: 'owner@test.com', role: 'member' }];

      mockMembershipsService.findByOrganizationAndEmail.mockResolvedValue({
        id: 'mem-1',
        role: OrganizationRole.OWNER,
      } as never);

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
      expect(results[0].reason).toContain('owner');
    });

    it('should skip existing pending invitation when upsert=false', async () => {
      const rows = [{ email: 'pending@test.com', role: 'member' }];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne.mockResolvedValue({ id: 'inv-1', role: 'member' });

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
      expect(results[0].reason).toContain('Pending invitation');
    });

    it('should update existing pending invitation when upsert=true', async () => {
      const rows = [{ email: 'pending@test.com', role: 'admin' }];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne.mockResolvedValue({ id: 'inv-1', role: 'member' });

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        true,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.UPDATED);
      expect(queryRunner.manager.update).toHaveBeenCalled();
    });

    it('should create new invitation when no existing invitation found', async () => {
      const rows = [{ email: 'new@test.com', role: 'member' }];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(mockInvitationsService.create).toHaveBeenCalled();
    });

    it('should default role to member when not specified', async () => {
      const rows = [{ email: 'new@test.com' }];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne.mockResolvedValue(null);

      await processor.process(rows, organization, inviterId, false, false, queryRunner as never);

      expect(mockInvitationsService.create).toHaveBeenCalledWith(
        organization.id,
        inviterId,
        organization,
        expect.objectContaining({ role: OrganizationRole.MEMBER }),
      );
    });

    it('should report correct statuses in dry-run mode without persisting', async () => {
      const rows = [
        { email: 'new@test.com', role: 'member' },
        { email: 'existing@test.com', role: 'admin' },
      ];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'inv-1', role: 'member' });

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        true,
        true,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(results[1].status).toBe(BulkRowStatus.UPDATED);
      expect(mockInvitationsService.create).not.toHaveBeenCalled();
      expect(queryRunner.manager.update).not.toHaveBeenCalled();
    });

    it('should return correct row numbers (offset by +2 for header)', async () => {
      const rows = [
        { email: 'a@test.com', role: 'member' },
        { email: 'b@test.com', role: 'member' },
      ];
      const mockQb = queryRunner.manager.createQueryBuilder();
      mockQb.getOne.mockResolvedValue(null);

      const results = await processor.process(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].row).toBe(2);
      expect(results[1].row).toBe(3);
    });
  });
});
