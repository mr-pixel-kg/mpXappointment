import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { createMockUser, resetUserFactory } from '../../../test/factories/user.factory';
import { MembershipsService } from '../../memberships/memberships.service';
import { UsersService } from '../../users/users.service';
import { MemberResolverService } from './member-resolver.service';

describe('MemberResolverService', () => {
  let service: MemberResolverService;
  let mockUsersService: jest.Mocked<
    Pick<UsersService, 'findByEmail' | 'findByUsername' | 'findById'>
  >;
  let mockMembershipsService: jest.Mocked<
    Pick<MembershipsService, 'findByUserAndOrg' | 'findById' | 'findByOrganization'>
  >;

  const orgId = 'org-1';

  beforeEach(async () => {
    resetUserFactory();

    mockUsersService = {
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      findById: jest.fn(),
    };

    mockMembershipsService = {
      findByUserAndOrg: jest.fn(),
      findById: jest.fn(),
      findByOrganization: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MemberResolverService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: MembershipsService, useValue: mockMembershipsService },
      ],
    }).compile();

    service = module.get<MemberResolverService>(MemberResolverService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('resolve', () => {
    it('should resolve user by UUID (user found directly by ID)', async () => {
      const user = createMockUser({ id: '550e8400-e29b-41d4-a716-446655440000' });
      const membership = { id: 'mem-1', user, role: 'member' };

      mockUsersService.findById.mockResolvedValue(user);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(membership as never);

      const result = await service.resolve(user.id, orgId, 'owner');

      expect(result.user).toBe(user);
      expect(result.membership).toBe(membership);
      expect(mockUsersService.findById).toHaveBeenCalledWith(user.id);
    });

    it('should resolve user by UUID falling back to membership ID lookup', async () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440001';
      const user = createMockUser();
      const membership = {
        id: uuid,
        user,
        organization: { id: orgId },
        role: 'member',
      };

      mockUsersService.findById.mockRejectedValue(new Error('not found'));
      mockMembershipsService.findById.mockResolvedValue(membership as never);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(membership as never);

      const result = await service.resolve(uuid, orgId, 'owner');

      expect(result.user).toBe(user);
    });

    it('should resolve user by email (lowercased)', async () => {
      const user = createMockUser({ email: 'john@example.com' });
      const membership = { id: 'mem-1', user, role: 'member' };

      mockUsersService.findByEmail.mockResolvedValue(user);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(membership as never);

      const result = await service.resolve('John@Example.COM', orgId, 'owner');

      expect(mockUsersService.findByEmail).toHaveBeenCalledWith('john@example.com');
      expect(result.user).toBe(user);
    });

    it('should resolve user by username', async () => {
      const user = createMockUser({ username: 'johndoe' });
      const membership = { id: 'mem-1', user, role: 'member' };

      mockUsersService.findByUsername.mockResolvedValue(user);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(membership as never);

      const result = await service.resolve('johndoe', orgId, 'owner');

      expect(mockUsersService.findByUsername).toHaveBeenCalledWith('johndoe');
      expect(result.user).toBe(user);
    });

    it('should throw BadRequestException for empty value', async () => {
      await expect(service.resolve('', orgId, 'owner')).rejects.toThrow(BadRequestException);
      await expect(service.resolve('  ', orgId, 'owner')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when user is not found', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      await expect(service.resolve('unknown@test.com', orgId, 'owner')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.resolve('unknown@test.com', orgId, 'owner')).rejects.toThrow(
        'not found',
      );
    });

    it('should throw BadRequestException when user exists but is not org member', async () => {
      const user = createMockUser({ email: 'john@example.com' });

      mockUsersService.findByEmail.mockResolvedValue(user);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(null);

      await expect(service.resolve('john@example.com', orgId, 'owner')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.resolve('john@example.com', orgId, 'owner')).rejects.toThrow(
        'not a member of this organization',
      );
    });
  });

  describe('resolveMultiple', () => {
    it('should resolve comma-separated values and return array', async () => {
      const user1 = createMockUser({ email: 'a@test.com' });
      const user2 = createMockUser({ email: 'b@test.com' });
      const mem1 = { id: 'mem-1', user: user1, role: 'member' };
      const mem2 = { id: 'mem-2', user: user2, role: 'member' };

      mockUsersService.findByEmail.mockResolvedValueOnce(user1).mockResolvedValueOnce(user2);
      mockMembershipsService.findByUserAndOrg
        .mockResolvedValueOnce(mem1 as never)
        .mockResolvedValueOnce(mem2 as never);

      const results = await service.resolveMultiple('a@test.com,b@test.com', orgId, 'editors');

      expect(results).toHaveLength(2);
      expect(results[0].user).toBe(user1);
      expect(results[1].user).toBe(user2);
    });

    it('should return empty array for empty/whitespace input', async () => {
      const results = await service.resolveMultiple('  ', orgId, 'editors');

      expect(results).toHaveLength(0);
    });

    it('should throw BadRequestException on duplicate user in list', async () => {
      const user = createMockUser({ email: 'a@test.com' });
      const mem = { id: 'mem-1', user, role: 'member' };

      mockUsersService.findByEmail.mockResolvedValue(user);
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(mem as never);

      await expect(
        service.resolveMultiple('a@test.com,a@test.com', orgId, 'editors'),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.resolveMultiple('a@test.com,a@test.com', orgId, 'editors'),
      ).rejects.toThrow('duplicate user');
    });
  });

  describe('resolveAllMembers', () => {
    it('should return all memberships mapped to ResolvedMember', async () => {
      const user1 = createMockUser();
      const user2 = createMockUser();
      const memberships = [
        { id: 'mem-1', user: user1, role: 'member' },
        { id: 'mem-2', user: user2, role: 'admin' },
      ];

      mockMembershipsService.findByOrganization.mockResolvedValue(memberships as never);

      const results = await service.resolveAllMembers(orgId);

      expect(results).toHaveLength(2);
      expect(results[0].user).toBe(user1);
      expect(results[1].user).toBe(user2);
    });
  });
});
