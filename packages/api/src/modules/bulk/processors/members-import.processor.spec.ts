import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { createMockQueryRunner, type MockQueryRunner } from '../../../test/mocks';
import { MembershipsService } from '../../memberships/memberships.service';
import { InvitationsImportProcessor } from './invitations-import.processor';
import { MembersImportProcessor } from './members-import.processor';

describe('MembersImportProcessor', () => {
  let processor: MembersImportProcessor;
  let mockInvitationsProcessor: jest.Mocked<Pick<InvitationsImportProcessor, 'process'>>;
  let mockMembershipsService: jest.Mocked<Pick<MembershipsService, 'findByOrganization'>>;
  let queryRunner: MockQueryRunner;

  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;
  const inviterId = 'user-1';

  beforeEach(async () => {
    mockInvitationsProcessor = {
      process: jest.fn().mockResolvedValue([]),
    };

    mockMembershipsService = {
      findByOrganization: jest.fn(),
    };

    queryRunner = createMockQueryRunner();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembersImportProcessor,
        { provide: InvitationsImportProcessor, useValue: mockInvitationsProcessor },
        { provide: MembershipsService, useValue: mockMembershipsService },
      ],
    }).compile();

    processor = module.get<MembersImportProcessor>(MembersImportProcessor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const setupOrgOwner = (email: string) => {
    mockMembershipsService.findByOrganization.mockResolvedValue([
      { id: 'mem-1', user: { email }, role: OrganizationRole.OWNER },
      { id: 'mem-2', user: { email: 'other@test.com' }, role: OrganizationRole.MEMBER },
    ] as never);
  };

  describe('process', () => {
    it('should throw when no row has role "owner"', async () => {
      const rows = [
        { email: 'a@test.com', role: 'member' },
        { email: 'b@test.com', role: 'admin' },
      ];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow('role "owner"');
    });

    it('should throw when owner row has no email', async () => {
      const rows = [{ email: '', role: 'owner' }];

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow('missing an email');
    });

    it('should throw when organization has no current owner', async () => {
      const rows = [{ email: 'owner@test.com', role: 'owner' }];
      mockMembershipsService.findByOrganization.mockResolvedValue([
        { id: 'mem-1', user: { email: 'other@test.com' }, role: OrganizationRole.MEMBER },
      ] as never);

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow('no owner');
    });

    it('should throw when CSV owner email does not match current org owner', async () => {
      const rows = [{ email: 'wrong@test.com', role: 'owner' }];
      setupOrgOwner('real-owner@test.com');

      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        processor.process(rows, organization, inviterId, false, false, queryRunner as never),
      ).rejects.toThrow('does not match');
    });

    it('should delegate to InvitationsImportProcessor on success', async () => {
      const rows = [
        { email: 'owner@test.com', role: 'owner' },
        { email: 'member@test.com', role: 'member' },
      ];
      setupOrgOwner('owner@test.com');

      await processor.process(rows, organization, inviterId, false, false, queryRunner as never);

      expect(mockInvitationsProcessor.process).toHaveBeenCalledWith(
        rows,
        organization,
        inviterId,
        false,
        false,
        queryRunner,
        true,
      );
    });

    it('should pass through upsert and dryRun parameters', async () => {
      const rows = [{ email: 'owner@test.com', role: 'owner' }];
      setupOrgOwner('owner@test.com');

      await processor.process(rows, organization, inviterId, true, true, queryRunner as never);

      expect(mockInvitationsProcessor.process).toHaveBeenCalledWith(
        rows,
        organization,
        inviterId,
        true,
        true,
        queryRunner,
        true,
      );
    });
  });
});
