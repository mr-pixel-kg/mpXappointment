import { BadRequestException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import {
  createMockMembership,
  createOwnerMembership,
  createAdminMembership,
  resetMembershipFactory,
  createMockOrganization,
  resetOrganizationFactory,
  createMockUser,
  resetUserFactory,
} from '../../test/factories';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { MembershipSortField } from './dto/membership-query.dto';
import { OrganizationSortField } from '../organizations/dto/organization-query.dto';
import { AuditService } from '../audit/audit.service';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { Membership } from './entities/membership.entity';
import { MembershipsService } from './memberships.service';

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));

import { paginate } from 'nestjs-typeorm-paginate';

describe('MembershipsService', () => {
  let service: MembershipsService;
  let membershipRepository: MockRepository<Membership>;
  let mockOrganizationQuotaService: jest.Mocked<OrganizationQuotaService>;
  let mockAuditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    resetMembershipFactory();
    resetOrganizationFactory();
    resetUserFactory();

    membershipRepository = createMockRepository<Membership>();
    mockOrganizationQuotaService = {
      canAddUser: jest.fn().mockResolvedValue(true),
      canAddCalendar: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<OrganizationQuotaService>;
    mockAuditService = {
      log: jest.fn(),
      logSync: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipsService,
        { provide: getRepositoryToken(Membership), useValue: membershipRepository },
        { provide: OrganizationQuotaService, useValue: mockOrganizationQuotaService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<MembershipsService>(MembershipsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByUserAndOrg', () => {
    it('should return membership when found', async () => {
      const mockMembership = createMockMembership();
      membershipRepository.findOne!.mockResolvedValue(mockMembership);

      const result = await service.findByUserAndOrg('user-1', 'org-1');

      expect(result).toEqual(mockMembership);
      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { user: { id: 'user-1' }, organization: { id: 'org-1' } },
        relations: ['user', 'organization'],
      });
    });

    it('should return null when not found', async () => {
      membershipRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByUserAndOrg('user-1', 'org-1');

      expect(result).toBeNull();
    });
  });

  describe('findByUser', () => {
    it('should return memberships array using query builder', async () => {
      const memberships = [createMockMembership(), createMockMembership()];
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      mockQueryBuilder.getMany!.mockResolvedValue(memberships);
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByUser('user-1');

      expect(result).toEqual(memberships);
      expect(result).toHaveLength(2);
      expect(membershipRepository.createQueryBuilder).toHaveBeenCalledWith('membership');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'membership.organization',
        'organization',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('organization.logo', 'logo');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'organization.quota',
        'quota',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('membership.userId = :userId', {
        userId: 'user-1',
      });
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });

  describe('findByOrganization', () => {
    it('should return sorted memberships', async () => {
      const memberships = [
        createOwnerMembership(),
        createAdminMembership(),
        createMockMembership(),
      ];
      membershipRepository.find!.mockResolvedValue(memberships);

      const result = await service.findByOrganization('org-1');

      expect(result).toEqual(memberships);
      expect(result).toHaveLength(3);
      expect(membershipRepository.find).toHaveBeenCalledWith({
        where: { organization: { id: 'org-1' } },
        relations: ['user', 'organization'],
        order: {
          role: 'ASC',
          createdAt: 'ASC',
        },
      });
    });
  });

  describe('findById', () => {
    it('should return membership when found', async () => {
      const mockMembership = createMockMembership();
      membershipRepository.findOne!.mockResolvedValue(mockMembership);

      const result = await service.findById('membership-1');

      expect(result).toEqual(mockMembership);
      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'membership-1' },
        relations: ['user', 'organization'],
      });
    });

    it('should throw NotFoundException when not found', async () => {
      membershipRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Membership not found'),
      );
    });
  });

  describe('create', () => {
    it('should check quota, create membership, and log audit', async () => {
      const org = createMockOrganization({ id: 'org-1' });
      const user = createMockUser({ id: 'user-1' });
      const createdMembership = createMockMembership({
        id: 'new-membership',
        organization: org,
        user,
        role: OrganizationRole.MEMBER,
      });

      mockOrganizationQuotaService.canAddUser.mockResolvedValue(true);
      membershipRepository.create!.mockReturnValue(createdMembership);
      membershipRepository.save!.mockResolvedValue(createdMembership);

      const result = await service.create('org-1', 'user-1', OrganizationRole.MEMBER);

      expect(mockOrganizationQuotaService.canAddUser).toHaveBeenCalledWith('org-1');
      expect(membershipRepository.create).toHaveBeenCalledWith({
        organization: { id: 'org-1' },
        user: { id: 'user-1' },
        role: OrganizationRole.MEMBER,
      });
      expect(membershipRepository.save).toHaveBeenCalledWith(createdMembership);
      expect(result).toEqual(createdMembership);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: 'user',
          eventType: 'membership.created',
          resourceType: 'membership',
          resourceId: 'new-membership',
          status: 'success',
          metadata: {
            organizationId: 'org-1',
            role: OrganizationRole.MEMBER,
          },
        }),
      );
    });

    it('should throw ForbiddenException when quota exceeded', async () => {
      mockOrganizationQuotaService.canAddUser.mockResolvedValue(false);

      await expect(service.create('org-1', 'user-1', OrganizationRole.MEMBER)).rejects.toThrow(
        new ForbiddenException('User quota exceeded'),
      );

      expect(membershipRepository.create).not.toHaveBeenCalled();
      expect(membershipRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('updateRole', () => {
    const orgId = 'org-1';
    const actorUser = createMockUser({ id: 'actor-user-id' });
    const actorMembership = createOwnerMembership({ user: actorUser });

    it('should update role and log audit with changes', async () => {
      const targetUser = createMockUser({ id: 'target-user-id' });
      const targetMembership = createMockMembership({
        id: 'target-membership',
        user: targetUser,
        role: OrganizationRole.MEMBER,
      });
      const updatedMembership = {
        ...targetMembership,
        role: OrganizationRole.ADMIN,
      } as Membership;

      membershipRepository.findOne!.mockResolvedValue(targetMembership);
      membershipRepository.save!.mockResolvedValue(updatedMembership);

      const result = await service.updateRole(
        orgId,
        'target-membership',
        OrganizationRole.ADMIN,
        actorMembership,
        'actor-user-id',
      );

      expect(result).toEqual(updatedMembership);
      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'target-membership', organization: { id: orgId } },
        relations: ['user', 'organization'],
      });
      expect(membershipRepository.save).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user-id',
          eventType: 'membership.updated',
          resourceType: 'membership',
          resourceId: 'target-membership',
          status: 'success',
          changes: {
            role: { old: OrganizationRole.MEMBER, new: OrganizationRole.ADMIN },
          },
          metadata: {
            organizationId: orgId,
            targetUserId: 'target-user-id',
          },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      membershipRepository.findOne!.mockResolvedValue(null);

      await expect(
        service.updateRole(
          orgId,
          'nonexistent',
          OrganizationRole.ADMIN,
          actorMembership,
          'actor-user-id',
        ),
      ).rejects.toThrow(new NotFoundException('Member not found in this organization'));
    });

    it('should throw ForbiddenException when target is OWNER', async () => {
      const ownerUser = createMockUser({ id: 'owner-user-id' });
      const ownerMembership = createOwnerMembership({
        id: 'owner-membership',
        user: ownerUser,
      });
      membershipRepository.findOne!.mockResolvedValue(ownerMembership);

      await expect(
        service.updateRole(
          orgId,
          'owner-membership',
          OrganizationRole.ADMIN,
          actorMembership,
          'actor-user-id',
        ),
      ).rejects.toThrow(new ForbiddenException('Cannot change the role of the organization owner'));
    });

    it('should throw BadRequestException when promoting to OWNER', async () => {
      const targetUser = createMockUser({ id: 'target-user-id' });
      const targetMembership = createMockMembership({
        id: 'target-membership',
        user: targetUser,
        role: OrganizationRole.MEMBER,
      });
      membershipRepository.findOne!.mockResolvedValue(targetMembership);

      await expect(
        service.updateRole(
          orgId,
          'target-membership',
          OrganizationRole.OWNER,
          actorMembership,
          'actor-user-id',
        ),
      ).rejects.toThrow(
        new BadRequestException('Cannot promote to owner. Use the transfer ownership endpoint.'),
      );
    });

    it('should throw BadRequestException when changing own role', async () => {
      const selfUser = createMockUser({ id: 'actor-user-id' });
      const selfMembership = createAdminMembership({
        id: 'self-membership',
        user: selfUser,
      });
      membershipRepository.findOne!.mockResolvedValue(selfMembership);

      await expect(
        service.updateRole(
          orgId,
          'self-membership',
          OrganizationRole.MEMBER,
          actorMembership,
          'actor-user-id',
        ),
      ).rejects.toThrow(new BadRequestException('Cannot change your own role'));
    });
  });

  describe('removeById', () => {
    const orgId = 'org-1';
    const actorUser = createMockUser({ id: 'actor-user-id' });
    const actorMembership = createOwnerMembership({ user: actorUser });

    it('should soft delete and log audit', async () => {
      const targetUser = createMockUser({ id: 'target-user-id' });
      const targetMembership = createMockMembership({
        id: 'target-membership',
        user: targetUser,
        role: OrganizationRole.MEMBER,
      });
      membershipRepository.findOne!.mockResolvedValue(targetMembership);
      membershipRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.removeById(orgId, 'target-membership', actorMembership, 'actor-user-id');

      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'target-membership', organization: { id: orgId } },
        relations: ['user', 'organization'],
      });
      expect(membershipRepository.softDelete).toHaveBeenCalledWith('target-membership');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user-id',
          eventType: 'membership.removed',
          resourceType: 'membership',
          resourceId: 'target-membership',
          status: 'success',
          metadata: {
            organizationId: orgId,
            removedUserId: 'target-user-id',
            removedRole: OrganizationRole.MEMBER,
          },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      membershipRepository.findOne!.mockResolvedValue(null);

      await expect(
        service.removeById(orgId, 'nonexistent', actorMembership, 'actor-user-id'),
      ).rejects.toThrow(new NotFoundException('Member not found in this organization'));
    });

    it('should throw ForbiddenException when target is OWNER', async () => {
      const ownerUser = createMockUser({ id: 'owner-user-id' });
      const ownerMembership = createOwnerMembership({
        id: 'owner-membership',
        user: ownerUser,
      });
      membershipRepository.findOne!.mockResolvedValue(ownerMembership);

      await expect(
        service.removeById(orgId, 'owner-membership', actorMembership, 'actor-user-id'),
      ).rejects.toThrow(new ForbiddenException('Cannot remove the organization owner'));
    });

    it('should throw BadRequestException when removing self', async () => {
      const selfUser = createMockUser({ id: 'actor-user-id' });
      const selfMembership = createAdminMembership({
        id: 'self-membership',
        user: selfUser,
      });
      membershipRepository.findOne!.mockResolvedValue(selfMembership);

      await expect(
        service.removeById(orgId, 'self-membership', actorMembership, 'actor-user-id'),
      ).rejects.toThrow(new BadRequestException('Cannot remove yourself. Use the leave endpoint.'));
    });
  });

  describe('leave', () => {
    it('should soft delete and log audit', async () => {
      const user = createMockUser({ id: 'user-1' });
      const org = createMockOrganization({ id: 'org-1' });
      const membership = createMockMembership({
        id: 'membership-1',
        user,
        organization: org,
        role: OrganizationRole.MEMBER,
      });
      membershipRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.leave(membership);

      expect(membershipRepository.softDelete).toHaveBeenCalledWith('membership-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: 'user',
          eventType: 'membership.left',
          resourceType: 'membership',
          resourceId: 'membership-1',
          status: 'success',
          metadata: {
            organizationId: 'org-1',
            role: OrganizationRole.MEMBER,
          },
        }),
      );
    });

    it('should throw ForbiddenException when owner tries to leave', async () => {
      const ownerMembership = createOwnerMembership();

      await expect(service.leave(ownerMembership)).rejects.toThrow(
        new ForbiddenException('Owner cannot leave the organization. Transfer ownership first.'),
      );

      expect(membershipRepository.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('transferOwnership', () => {
    const orgId = 'org-1';
    const fromUserId = 'from-user-id';
    const toUserId = 'to-user-id';

    let mockQueryRunner: {
      connect: jest.Mock;
      startTransaction: jest.Mock;
      commitTransaction: jest.Mock;
      rollbackTransaction: jest.Mock;
      release: jest.Mock;
      manager: {
        createQueryBuilder: jest.Mock;
      };
    };

    beforeEach(() => {
      mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          createQueryBuilder: jest.fn().mockReturnValue({
            update: jest.fn().mockReturnThis(),
            set: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            execute: jest.fn().mockResolvedValue(undefined),
          }),
        },
      };
      membershipRepository.manager = {
        connection: {
          createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        },
      } as any;
    });

    it('should validate and transfer ownership in transaction, then log audit', async () => {
      const currentOwner = createOwnerMembership({
        user: createMockUser({ id: fromUserId }),
      });
      const newOwner = createAdminMembership({
        user: createMockUser({ id: toUserId }),
      });

      membershipRepository
        .findOne!.mockResolvedValueOnce(currentOwner)
        .mockResolvedValueOnce(newOwner);

      await service.transferOwnership(orgId, fromUserId, toUserId);

      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { organization: { id: orgId }, user: { id: fromUserId } },
      });
      expect(membershipRepository.findOne).toHaveBeenCalledWith({
        where: { organization: { id: orgId }, user: { id: toUserId } },
      });
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.createQueryBuilder).toHaveBeenCalledTimes(2);
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: fromUserId,
          actorType: 'user',
          eventType: 'organization.ownership_transferred',
          resourceType: 'organization',
          resourceId: orgId,
          status: 'success',
          metadata: {
            previousOwnerId: fromUserId,
            newOwnerId: toUserId,
          },
        }),
      );
    });

    it('should throw ForbiddenException when not owner', async () => {
      const nonOwner = createAdminMembership({
        user: createMockUser({ id: fromUserId }),
      });
      membershipRepository.findOne!.mockResolvedValueOnce(nonOwner);

      await expect(service.transferOwnership(orgId, fromUserId, toUserId)).rejects.toThrow(
        new ForbiddenException('Only the owner can transfer ownership'),
      );

      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when current owner not found', async () => {
      membershipRepository.findOne!.mockResolvedValueOnce(null);

      await expect(service.transferOwnership(orgId, fromUserId, toUserId)).rejects.toThrow(
        new ForbiddenException('Only the owner can transfer ownership'),
      );
    });

    it('should throw NotFoundException when target not a member', async () => {
      const currentOwner = createOwnerMembership({
        user: createMockUser({ id: fromUserId }),
      });
      membershipRepository.findOne!.mockResolvedValueOnce(currentOwner).mockResolvedValueOnce(null);

      await expect(service.transferOwnership(orgId, fromUserId, toUserId)).rejects.toThrow(
        new NotFoundException('Target user is not a member of this organization'),
      );
    });

    it('should throw BadRequestException for self-transfer', async () => {
      const currentOwner = createOwnerMembership({
        user: createMockUser({ id: fromUserId }),
      });
      const sameMember = createOwnerMembership({
        user: createMockUser({ id: fromUserId }),
      });
      membershipRepository
        .findOne!.mockResolvedValueOnce(currentOwner)
        .mockResolvedValueOnce(sameMember);

      await expect(service.transferOwnership(orgId, fromUserId, fromUserId)).rejects.toThrow(
        new BadRequestException('Cannot transfer ownership to yourself'),
      );
    });

    it('should rollback transaction on error and release query runner', async () => {
      const currentOwner = createOwnerMembership({
        user: createMockUser({ id: fromUserId }),
      });
      const newOwner = createAdminMembership({
        user: createMockUser({ id: toUserId }),
      });
      membershipRepository
        .findOne!.mockResolvedValueOnce(currentOwner)
        .mockResolvedValueOnce(newOwner);

      const error = new Error('DB error');
      mockQueryRunner.manager.createQueryBuilder.mockReturnValue({
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockRejectedValue(error),
      });

      await expect(service.transferOwnership(orgId, fromUserId, toUserId)).rejects.toThrow(error);

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('existsForUserInOrg', () => {
    it('should return true when membership exists', async () => {
      membershipRepository.count!.mockResolvedValue(1);

      const result = await service.existsForUserInOrg('user-1', 'org-1');

      expect(result).toBe(true);
      expect(membershipRepository.count).toHaveBeenCalledWith({
        where: { user: { id: 'user-1' }, organization: { id: 'org-1' } },
      });
    });

    it('should return false when membership does not exist', async () => {
      membershipRepository.count!.mockResolvedValue(0);

      const result = await service.existsForUserInOrg('user-1', 'org-1');

      expect(result).toBe(false);
      expect(membershipRepository.count).toHaveBeenCalledWith({
        where: { user: { id: 'user-1' }, organization: { id: 'org-1' } },
      });
    });
  });

  describe('findByOrganizationAndEmail', () => {
    it('should return membership when found by organization and email', async () => {
      const mockMembership = createMockMembership();
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockMembership);
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByOrganizationAndEmail('org-1', 'test@example.com');

      expect(result).toEqual(mockMembership);
      expect(membershipRepository.createQueryBuilder).toHaveBeenCalledWith('membership');
      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith('membership.user', 'user');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'membership.organizationId = :organizationId',
        { organizationId: 'org-1' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('LOWER(user.email) = LOWER(:email)', {
        email: 'test@example.com',
      });
    });

    it('should return null when not found', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByOrganizationAndEmail('org-1', 'nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findByUserPaginated', () => {
    it('should use default params', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      const result = await service.findByUserPaginated('user-1', {});

      expect(paginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'membership.organization',
        'organization',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('organization.logo', 'logo');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'organization.quota',
        'quota',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('membership.userId = :userId', {
        userId: 'user-1',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('organization.name', 'ASC');
      expect(result).toEqual(paginationResult);
    });

    it('should sort by org name or createdAt', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      await service.findByUserPaginated('user-1', {
        sort: OrganizationSortField.CREATED_AT,
        order: SortOrder.DESC,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('organization.createdAt', 'DESC');
    });
  });

  describe('findByOrganizationPaginated', () => {
    it('should use default params', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      const result = await service.findByOrganizationPaginated('org-1', {});

      expect(paginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('membership.user', 'user');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('user.avatar', 'avatar');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'membership.organizationId = :organizationId',
        { organizationId: 'org-1' },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('membership.role', 'ASC');
      expect(result).toEqual(paginationResult);
    });

    it('should apply search filter on username and email', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      await service.findByOrganizationPaginated('org-1', { search: 'john' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(user.username) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: '%john%' },
      );
    });

    it('should sort by different fields', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Membership>();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const paginationResult = {
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
        links: {},
      };
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      await service.findByOrganizationPaginated('org-1', {
        sort: MembershipSortField.CREATED_AT,
        order: SortOrder.DESC,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('membership.createdAt', 'DESC');

      jest.clearAllMocks();
      membershipRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue(paginationResult);

      await service.findByOrganizationPaginated('org-1', {
        sort: MembershipSortField.NAME,
        order: SortOrder.ASC,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('user.name', 'ASC');
    });
  });
});
