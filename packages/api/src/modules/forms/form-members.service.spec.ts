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
  createMockForm,
  resetFormFactory,
  createMockFormMember,
  createOwnerFormMember,
  resetFormMemberFactory,
  createMockOrganization,
  resetOrganizationFactory,
  createMockMembership,
  resetMembershipFactory,
} from '../../test/factories';
import { FormRole } from '../../common/enums/form-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from '../audit/audit.service';
import { MembershipsService } from '../memberships/memberships.service';
import { FormMember } from './entities/form-member.entity';
import { FormMembersService } from './form-members.service';
import { FormMemberSortField } from './dto/form-member-query.dto';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn(),
}));
import { paginate } from 'nestjs-typeorm-paginate';
const mockPaginate = paginate as jest.Mock;

jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

describe('FormMembersService', () => {
  let service: FormMembersService;
  let formMemberRepo: MockRepository<FormMember>;
  let mockMembershipsService: { findByUserAndOrg: jest.Mock };
  let mockAuditService: { log: jest.Mock; logSync: jest.Mock };

  beforeEach(async () => {
    resetUserFactory();
    resetFormFactory();
    resetFormMemberFactory();
    resetOrganizationFactory();
    resetMembershipFactory();

    formMemberRepo = createMockRepository<FormMember>();
    mockMembershipsService = { findByUserAndOrg: jest.fn() };
    mockAuditService = { log: jest.fn(), logSync: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormMembersService,
        { provide: getRepositoryToken(FormMember), useValue: formMemberRepo },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<FormMembersService>(FormMembersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByFormPaginated', () => {
    let mockQueryBuilder: MockQueryBuilder<FormMember>;

    beforeEach(() => {
      mockQueryBuilder = createMockQueryBuilder<FormMember>();
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should use default params when none are provided', async () => {
      const user = createMockUser({ id: 'user-1' });
      const member = createMockFormMember({ id: 'fm-1', user });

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

      const result = await service.findByFormPaginated('form-1', {});

      expect(formMemberRepo.createQueryBuilder).toHaveBeenCalledWith('member');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('member.user', 'user');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('user.avatar', 'avatar');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('member.formId = :formId', {
        formId: 'form-1',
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

      await service.findByFormPaginated('form-1', { search: ' Jane ' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(user.username) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: '%jane%' },
      );
    });

    it('should sort by name using specified sort and order', async () => {
      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 10, totalPages: 0, currentPage: 1 },
      });

      await service.findByFormPaginated('form-1', {
        sort: FormMemberSortField.NAME,
        order: SortOrder.DESC,
        page: 3,
        limit: 10,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('user.username', 'DESC');
      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 3, limit: 10 });
    });

    it('should return empty results when no members exist', async () => {
      mockPaginate.mockResolvedValue({
        items: [],
        meta: { itemCount: 0, totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1 },
      });

      const result = await service.findByFormPaginated('form-1', {});

      expect(result.items).toHaveLength(0);
      expect(result.meta.totalItems).toBe(0);
    });
  });

  describe('addMember', () => {
    const org = createMockOrganization({ id: 'org-1' });
    const form = createMockForm({ id: 'form-1', organization: org });

    it('should add a member and log audit', async () => {
      const actorUser = createMockUser({ id: 'actor-user' });
      const actorMember = createOwnerFormMember({ user: actorUser });
      const newUser = createMockUser({ id: 'new-user' });

      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const addMemberQb = createMockQueryBuilder<FormMember>();
      addMemberQb.getOne!.mockResolvedValue(null);
      formMemberRepo.createQueryBuilder!.mockReturnValue(addMemberQb as never);

      const savedMember = createMockFormMember({
        id: 'saved-member-1',
        user: newUser,
        role: FormRole.EDITOR,
      });
      formMemberRepo.create!.mockReturnValue(savedMember);
      formMemberRepo.save!.mockResolvedValue(savedMember);

      const memberWithRelations = createMockFormMember({
        id: 'saved-member-1',
        user: newUser,
        role: FormRole.EDITOR,
      });
      formMemberRepo.findOne!.mockResolvedValue(memberWithRelations);

      const result = await service.addMember(form, actorMember, 'actor-user', {
        userId: 'new-user',
        role: FormRole.EDITOR,
      });

      expect(mockMembershipsService.findByUserAndOrg).toHaveBeenCalledWith('new-user', 'org-1');
      expect(formMemberRepo.create).toHaveBeenCalledWith({
        form: { id: 'form-1' },
        user: { id: 'new-user' },
        role: FormRole.EDITOR,
      });
      expect(formMemberRepo.save).toHaveBeenCalledWith(savedMember);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'form.member_added',
          resourceType: 'form_member',
          resourceId: 'saved-member-1',
          status: 'success',
          metadata: {
            formId: 'form-1',
            addedUserId: 'new-user',
            role: FormRole.EDITOR,
          },
        }),
      );
      expect(result.id).toBe('saved-member-1');
      expect(result.role).toBe(FormRole.EDITOR);
    });

    it('should throw ForbiddenException when non-owner assigns OWNER role', async () => {
      const actorMember = createMockFormMember({ role: FormRole.EDITOR });

      await expect(
        service.addMember(form, actorMember, 'actor-user', {
          userId: 'new-user',
          role: FormRole.OWNER,
        }),
      ).rejects.toThrow(new ForbiddenException('Only the form owner can assign owner role'));
    });

    it('should throw BadRequestException when user is not in organization', async () => {
      const actorMember = createOwnerFormMember();
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(null);

      await expect(
        service.addMember(form, actorMember, 'actor-user', {
          userId: 'non-org-user',
          role: FormRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('User must be a member of the organization'));
    });

    it('should throw BadRequestException when user is already a member', async () => {
      const actorMember = createOwnerFormMember();
      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const existingQb = createMockQueryBuilder<FormMember>();
      existingQb.getOne!.mockResolvedValue(createMockFormMember());
      formMemberRepo.createQueryBuilder!.mockReturnValue(existingQb as never);

      await expect(
        service.addMember(form, actorMember, 'actor-user', {
          userId: 'existing-user',
          role: FormRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('User is already a member of this form'));
    });

    it('should return response with user data including mapped fields', async () => {
      const actorMember = createOwnerFormMember();
      const newUser = createMockUser({
        id: 'new-user',
        username: 'janesmith',
        email: 'jane@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
      });

      mockMembershipsService.findByUserAndOrg.mockResolvedValue(createMockMembership());

      const addMemberQb = createMockQueryBuilder<FormMember>();
      addMemberQb.getOne!.mockResolvedValue(null);
      formMemberRepo.createQueryBuilder!.mockReturnValue(addMemberQb as never);

      const savedMember = createMockFormMember({
        id: 'saved-id',
        user: newUser,
        role: FormRole.VIEWER,
      });
      formMemberRepo.create!.mockReturnValue(savedMember);
      formMemberRepo.save!.mockResolvedValue(savedMember);

      const memberWithRelations = createMockFormMember({
        id: 'saved-id',
        user: newUser,
        role: FormRole.VIEWER,
      });
      formMemberRepo.findOne!.mockResolvedValue(memberWithRelations);

      const result = await service.addMember(form, actorMember, 'actor-user', {
        userId: 'new-user',
      });

      expect(result.formId).toBe('form-1');
      expect(result.user.id).toBe('new-user');
      expect(result.user.username).toBe('janesmith');
      expect(result.user.email).toBe('jane@example.com');
      expect(result.user.firstName).toBe('Jane');
      expect(result.user.lastName).toBe('Smith');
      expect(result.user.avatar).toBeNull();
      expect(result.role).toBe(FormRole.VIEWER);
    });
  });

  describe('updateMemberRole', () => {
    it('should update role and log audit', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockFormMember({
        id: 'member-1',
        user: targetUser,
        role: FormRole.VIEWER,
      });
      const actorMember = createOwnerFormMember();

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const updatedMember = { ...targetMember, role: FormRole.EDITOR } as FormMember;
      formMemberRepo.save!.mockResolvedValue(updatedMember);

      const result = await service.updateMemberRole(
        'form-1',
        'member-1',
        actorMember,
        'actor-user',
        { role: FormRole.EDITOR },
      );

      expect(result.role).toBe(FormRole.EDITOR);
      expect(formMemberRepo.save).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'form.member_updated',
          resourceType: 'form_member',
          resourceId: 'member-1',
          status: 'success',
          changes: { role: { old: FormRole.VIEWER, new: FormRole.EDITOR } },
          metadata: { formId: 'form-1', targetUserId: 'target-user' },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(null);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('form-1', 'nonexistent', null, 'actor-user', {
          role: FormRole.EDITOR,
        }),
      ).rejects.toThrow(new NotFoundException('Form member not found'));
    });

    it('should throw BadRequestException when changing own role', async () => {
      const actorUser = createMockUser({ id: 'actor-user' });
      const targetMember = createMockFormMember({
        id: 'member-1',
        user: actorUser,
        role: FormRole.EDITOR,
      });
      const actorMember = createOwnerFormMember({ user: actorUser });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('form-1', 'member-1', actorMember, 'actor-user', {
          role: FormRole.VIEWER,
        }),
      ).rejects.toThrow(new BadRequestException('Cannot change your own role'));
    });

    it('should throw ForbiddenException when non-owner modifies OWNER role', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockFormMember({
        id: 'member-1',
        user: targetUser,
        role: FormRole.OWNER,
      });
      const actorMember = createMockFormMember({ role: FormRole.EDITOR });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(
        service.updateMemberRole('form-1', 'member-1', actorMember, 'actor-user', {
          role: FormRole.EDITOR,
        }),
      ).rejects.toThrow(new ForbiddenException('Only the form owner can modify owner roles'));
    });
  });

  describe('removeMember', () => {
    it('should remove member and log audit', async () => {
      const targetUser = createMockUser({ id: 'target-user' });
      const targetMember = createMockFormMember({
        id: 'member-1',
        user: targetUser,
        role: FormRole.EDITOR,
      });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(targetMember);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);
      formMemberRepo.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.removeMember('form-1', 'member-1', 'actor-user');

      expect(formMemberRepo.delete).toHaveBeenCalledWith('member-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-user',
          actorType: 'user',
          eventType: 'form.member_removed',
          resourceType: 'form_member',
          resourceId: 'member-1',
          status: 'success',
          metadata: {
            formId: 'form-1',
            removedUserId: 'target-user',
            removedRole: FormRole.EDITOR,
          },
        }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(null);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.removeMember('form-1', 'nonexistent', 'actor-user')).rejects.toThrow(
        new NotFoundException('Form member not found'),
      );
    });

    it('should throw ForbiddenException when removing owner', async () => {
      const ownerUser = createMockUser({ id: 'owner-user' });
      const ownerMember = createOwnerFormMember({
        id: 'owner-member',
        user: ownerUser,
      });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(ownerMember);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.removeMember('form-1', 'owner-member', 'actor-user')).rejects.toThrow(
        new ForbiddenException('Cannot remove the form owner'),
      );

      expect(formMemberRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('leave', () => {
    it('should leave form and log audit', async () => {
      const membership = createMockFormMember({
        id: 'member-1',
        role: FormRole.EDITOR,
      });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(membership);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);
      formMemberRepo.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.leave('form-1', 'user-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: 'user',
          eventType: 'form.member_left',
          resourceType: 'form_member',
          resourceId: 'member-1',
          status: 'success',
          metadata: { formId: 'form-1', role: FormRole.EDITOR },
        }),
      );
      expect(formMemberRepo.delete).toHaveBeenCalledWith('member-1');
    });

    it('should throw ForbiddenException when owner tries to leave', async () => {
      const ownerMembership = createOwnerFormMember({ id: 'owner-member' });

      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(ownerMembership);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      await expect(service.leave('form-1', 'user-1')).rejects.toThrow(
        new ForbiddenException('Owner cannot leave the form. Transfer ownership first.'),
      );

      expect(formMemberRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('findMemberByUserId', () => {
    it('should return member when found', async () => {
      const member = createMockFormMember({ id: 'fm-1' });
      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(member);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const result = await service.findMemberByUserId('form-1', 'user-1');

      expect(result).toEqual(member);
      expect(formMemberRepo.createQueryBuilder).toHaveBeenCalledWith('member');
      expect(mockQb.where).toHaveBeenCalledWith('member.formId = :formId', {
        formId: 'form-1',
      });
      expect(mockQb.andWhere).toHaveBeenCalledWith('member.userId = :userId', {
        userId: 'user-1',
      });
    });

    it('should return null when not found', async () => {
      const mockQb = createMockQueryBuilder<FormMember>();
      mockQb.getOne!.mockResolvedValue(null);
      formMemberRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

      const result = await service.findMemberByUserId('form-1', 'user-1');

      expect(result).toBeNull();
    });
  });
});
