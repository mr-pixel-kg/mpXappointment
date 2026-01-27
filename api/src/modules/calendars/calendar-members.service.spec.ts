import { BadRequestException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockRepository,
  createMockQueryBuilder,
  type MockRepository,
  type MockQueryBuilder,
} from '../../test/mocks';
import {
  createMockUser,
  resetUserFactory,
  createMockCalendar,
  resetCalendarFactory,
  createMockCalendarMember,
  createOwnerCalendarMember,
  createEditorCalendarMember,
  resetCalendarMemberFactory,
  createMockOrganization,
  resetOrganizationFactory,
  createMockMembership,
  resetMembershipFactory,
} from '../../test/factories';
import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from '../audit/audit.service';
import { MembershipsService } from '../memberships/memberships.service';
import { CalendarMember } from './entities/calendar-member.entity';
import { CalendarMembersService } from './calendar-members.service';
import { CalendarMemberSortField } from './dto/calendar-member-query.dto';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));
import { paginate } from 'nestjs-typeorm-paginate';
const mockPaginate = paginate as jest.Mock;

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

describe('CalendarMembersService', () => {
  let service: CalendarMembersService;
  let calendarMemberRepo: MockRepository<CalendarMember>;
  let mockMembershipsService: { findByUserAndOrg: jest.Mock };
  let mockAuditService: { log: jest.Mock; logSync: jest.Mock };

  beforeEach(async () => {
    resetUserFactory();
    resetCalendarFactory();
    resetCalendarMemberFactory();
    resetOrganizationFactory();
    resetMembershipFactory();

    calendarMemberRepo = createMockRepository<CalendarMember>();
    mockMembershipsService = { findByUserAndOrg: jest.fn() };
    mockAuditService = { log: jest.fn(), logSync: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarMembersService,
        { provide: getRepositoryToken(CalendarMember), useValue: calendarMemberRepo },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<CalendarMembersService>(CalendarMembersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByCalendarPaginated', () => {
    let mockQueryBuilder: MockQueryBuilder<CalendarMember>;

    beforeEach(() => {
      mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should use default params when none are provided', async () => {
      const user = createMockUser({ id: 'user-1' });
      const member = createMockCalendarMember({ id: 'cm-1', user });

      mockPaginate.mockResolvedValue({
        items: [member],
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      });

      const result = await service.findByCalendarPaginated('calendar-1', {});

      expect(calendarMemberRepo.createQueryBuilder).toHaveBeenCalledWith('member');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('member.user', 'user');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('user.avatar', 'avatar');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('member.calendarId = :calendarId', {
        calendarId: 'calendar-1',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('member.role', 'ASC');
      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
      expect(result.items).toHaveLength(1);
      expect(result.meta.currentPage).toBe(1);
    });

    it('should apply search filter on username and email', async () => {
      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', { search: ' John ' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(user.username) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: '%john%' },
      );
    });

    it('should sort by role using specified sort and order', async () => {
      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 10, totalPages: 0, currentPage: 1 },
      });

      await service.findByCalendarPaginated('calendar-1', {
        sort: CalendarMemberSortField.NAME,
        order: SortOrder.DESC,
        page: 2,
        limit: 10,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('user.username', 'DESC');
      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 2, limit: 10 });
    });

    it('should return empty results when no members exist', async () => {
      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const result = await service.findByCalendarPaginated('calendar-1', {});

      expect(result.items).toHaveLength(0);
      expect(result.meta.totalItems).toBe(0);
    });
  });

  describe('addMember', () => {
    const org = createMockOrganization({ id: 'org-1' });
    const calendar = createMockCalendar({ id: 'calendar-1', organization: org });

    it('should add a member and log audit', async () => {
      const actorUser = createMockUser({ id: 'actor-user' });
      const actorMember = createOwnerCalendarMember({ user: actorUser });
      const newUser = createMockUser({ id: 'new-user' });

      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const addMemberQb = createMockQueryBuilder<CalendarMember>();
      addMemberQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(addMemberQb as never);

      const savedMember = createMockCalendarMember({
        id: 'saved-member-1',
        user: newUser,
        role: CalendarRole.EDITOR,
      });
      calendarMemberRepo.create!.mockReturnValue(savedMember);
      calendarMemberRepo.save!.mockResolvedValue(savedMember);

      const memberWithRelations = createMockCalendarMember({
        id: 'saved-member-1',
        user: newUser,
        role: CalendarRole.EDITOR,
      });
      calendarMemberRepo.findOne!.mockResolvedValue(memberWithRelations);

      const result = await service.addMember(calendar, actorMember, 'actor-user', {
        userId: 'new-user',
        role: CalendarRole.EDITOR,
      });

      expect(mockMembershipsService.findByUserAndOrg).toHaveBeenCalledWith('new-user', 'org-1');
      expect(calendarMemberRepo.create).toHaveBeenCalledWith({
        calendar: { id: 'calendar-1' },
        user: { id: 'new-user' },
        role: CalendarRole.EDITOR,
      });
      expect(calendarMemberRepo.save).toHaveBeenCalledWith(savedMember);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'calendar.member_added',
          resourceType: 'calendar_member',
          resourceId: 'saved-member-1',
          status: 'success',
          metadata: {
            calendarId: 'calendar-1',
            addedUserId: 'new-user',
            role: CalendarRole.EDITOR,
          },
        }),
      );
      expect(result.id).toBe('saved-member-1');
      expect(result.role).toBe(CalendarRole.EDITOR);
    });

    it('should throw ForbiddenException when non-owner assigns OWNER role', async () => {
      const actorMember = createEditorCalendarMember();

      await expect(
        service.addMember(calendar, actorMember, 'actor-user', {
          userId: 'new-user',
          role: CalendarRole.OWNER,
        }),
      ).rejects.toThrow(new ForbiddenException('Only the calendar owner can assign owner role'));
    });

    it('should throw BadRequestException when user is not in organization', async () => {
      const actorMember = createOwnerCalendarMember();
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(null);

      await expect(
        service.addMember(calendar, actorMember, 'actor-user', {
          userId: 'non-org-user',
          role: CalendarRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('User must be a member of the organization'));
    });

    it('should throw BadRequestException when user is already a member', async () => {
      const actorMember = createOwnerCalendarMember();
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const existingQb = createMockQueryBuilder<CalendarMember>();
      existingQb.getOne!.mockResolvedValue(createMockCalendarMember());
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(existingQb as never);

      await expect(
        service.addMember(calendar, actorMember, 'actor-user', {
          userId: 'existing-user',
          role: CalendarRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('User is already a member of this calendar'));
    });

    it('should return response with user data including mapped fields', async () => {
      const actorMember = createOwnerCalendarMember();
      const newUser = createMockUser({
        id: 'new-user',
        username: 'testuser',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
      });

      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const addMemberQb = createMockQueryBuilder<CalendarMember>();
      addMemberQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(addMemberQb as never);

      const savedMember = createMockCalendarMember({
        id: 'saved-id',
        user: newUser,
        role: CalendarRole.VIEWER,
      });
      calendarMemberRepo.create!.mockReturnValue(savedMember);
      calendarMemberRepo.save!.mockResolvedValue(savedMember);

      const memberWithRelations = createMockCalendarMember({
        id: 'saved-id',
        user: newUser,
        role: CalendarRole.VIEWER,
      });
      calendarMemberRepo.findOne!.mockResolvedValue(memberWithRelations);

      const result = await service.addMember(calendar, actorMember, 'actor-user', {
        userId: 'new-user',
      });

      expect(result.calendarId).toBe('calendar-1');
      expect(result.user.id).toBe('new-user');
      expect(result.user.username).toBe('testuser');
      expect(result.user.email).toBe('test@example.com');
      expect(result.user.firstName).toBe('Test');
      expect(result.user.lastName).toBe('User');
      expect(result.user.avatar).toBeNull();
      expect(result.role).toBe(CalendarRole.VIEWER);
    });
  });

  describe('updateMemberRole', () => {
    it('should update role and log audit', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockCalendarMember({
        id: 'member-1',
        user: targetUser,
        role: CalendarRole.VIEWER,
      });
      const actorMember = createOwnerCalendarMember();

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const updatedMember = { ...targetMember, role: CalendarRole.EDITOR } as CalendarMember;
      calendarMemberRepo.save!.mockResolvedValue(updatedMember);

      const result = await service.updateMemberRole(
        'calendar-1',
        'member-1',
        actorMember,
        'actor-user',
        { role: CalendarRole.EDITOR },
      );

      expect(result.role).toBe(CalendarRole.EDITOR);
      expect(calendarMemberRepo.save).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'calendar.member_updated',
          resourceType: 'calendar_member',
          resourceId: 'member-1',
          status: 'success',
          changes: { role: { old: CalendarRole.VIEWER, new: CalendarRole.EDITOR } },
          metadata: { calendarId: 'calendar-1', targetUserId: 'target-user' },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('calendar-1', 'nonexistent', null, 'actor-user', {
          role: CalendarRole.EDITOR,
        }),
      ).rejects.toThrow(new NotFoundException('Calendar member not found'));
    });

    it('should throw BadRequestException when changing own role', async () => {
      const actorUser = createMockUser({ id: 'actor-user' });
      const targetMember = createMockCalendarMember({
        id: 'member-1',
        user: actorUser,
        role: CalendarRole.EDITOR,
      });
      const actorMember = createOwnerCalendarMember({ user: actorUser });

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('calendar-1', 'member-1', actorMember, 'actor-user', {
          role: CalendarRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('Cannot change your own role'));
    });

    it('should throw ForbiddenException when non-owner modifies OWNER role', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockCalendarMember({
        id: 'member-1',
        user: targetUser,
        role: CalendarRole.OWNER,
      });
      const actorMember = createEditorCalendarMember();

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('calendar-1', 'member-1', actorMember, 'actor-user', {
          role: CalendarRole.EDITOR,
        }),
      ).rejects.toThrow(new ForbiddenException('Only the calendar owner can modify owner roles'));
    });
  });

  describe('removeMember', () => {
    it('should remove member and log audit', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockCalendarMember({
        id: 'member-1',
        user: targetUser,
        role: CalendarRole.EDITOR,
      });

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);
      calendarMemberRepo.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.removeMember('calendar-1', 'member-1', 'actor-user');

      expect(calendarMemberRepo.delete).toHaveBeenCalledWith('member-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'calendar.member_removed',
          resourceType: 'calendar_member',
          resourceId: 'member-1',
          status: 'success',
          metadata: {
            calendarId: 'calendar-1',
            removedUserId: 'target-user',
            removedRole: CalendarRole.EDITOR,
          },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.removeMember('calendar-1', 'nonexistent', 'actor-user')).rejects.toThrow(
        new NotFoundException('Calendar member not found'),
      );
    });

    it('should throw ForbiddenException when removing owner', async () => {
      const ownerUser = createMockUser({ id: 'owner-user' });
      const ownerMember = createOwnerCalendarMember({
        id: 'owner-member',
        user: ownerUser,
      });

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(ownerMember);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.removeMember('calendar-1', 'owner-member', 'actor-user'),
      ).rejects.toThrow(new ForbiddenException('Cannot remove the calendar owner'));

      expect(calendarMemberRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('leave', () => {
    it('should leave calendar and log audit', async () => {
      const membership = createMockCalendarMember({
        id: 'member-1',
        role: CalendarRole.EDITOR,
      });

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(membership);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);
      calendarMemberRepo.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.leave('calendar-1', 'user-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: 'user',
          eventType: 'calendar.member_left',
          resourceType: 'calendar_member',
          resourceId: 'member-1',
          status: 'success',
          metadata: { calendarId: 'calendar-1', role: CalendarRole.EDITOR },
        }),
      );
      expect(calendarMemberRepo.delete).toHaveBeenCalledWith('member-1');
    });

    it('should throw NotFoundException when not a member', async () => {
      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.leave('calendar-1', 'user-1')).rejects.toThrow(
        new NotFoundException('You are not a member of this calendar'),
      );
    });

    it('should throw ForbiddenException when owner tries to leave', async () => {
      const ownerMembership = createOwnerCalendarMember({ id: 'owner-member' });

      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(ownerMembership);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.leave('calendar-1', 'user-1')).rejects.toThrow(
        new ForbiddenException('Owner cannot leave the calendar. Transfer ownership first.'),
      );

      expect(calendarMemberRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('findMemberByUserId', () => {
    it('should return member when found', async () => {
      const member = createMockCalendarMember({ id: 'cm-1' });
      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(member);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const result = await service.findMemberByUserId('calendar-1', 'user-1');

      expect(result).toEqual(member);
      expect(calendarMemberRepo.createQueryBuilder).toHaveBeenCalledWith('member');
      expect(mockQb.where).toHaveBeenCalledWith('member.calendarId = :calendarId', {
        calendarId: 'calendar-1',
      });
      expect(mockQb.andWhere).toHaveBeenCalledWith('member.userId = :userId', {
        userId: 'user-1',
      });
    });

    it('should return null when not found', async () => {
      const mockQb = createMockQueryBuilder<CalendarMember>();
      mockQb.getOne!.mockResolvedValue(null);
      calendarMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const result = await service.findMemberByUserId('calendar-1', 'user-1');

      expect(result).toBeNull();
    });
  });

  describe('getCalendarOwners', () => {
    it('should return owner users', async () => {
      const ownerUser1 = createMockUser({ id: 'owner-1' });
      const ownerUser2 = createMockUser({ id: 'owner-2' });
      const ownerMembers = [
        createOwnerCalendarMember({ user: ownerUser1 }),
        createOwnerCalendarMember({ user: ownerUser2 }),
      ];

      calendarMemberRepo.find!.mockResolvedValue(ownerMembers);

      const result = await service.getCalendarOwners('calendar-1');

      expect(result).toEqual([ownerUser1, ownerUser2]);
      expect(calendarMemberRepo.find).toHaveBeenCalledWith({
        where: {
          calendar: { id: 'calendar-1' },
          role: CalendarRole.OWNER,
        },
        relations: ['user'],
      });
    });
  });
});
