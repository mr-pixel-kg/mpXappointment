jest.mock('crypto', () => ({
  randomBytes: jest.fn().mockReturnValue({
    toString: jest
      .fn()
      .mockReturnValue('mockedtoken64chars0123456789abcdef0123456789abcdef012345678901'),
  }),
}));

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn().mockResolvedValue({
    items: [],
    meta: {
      itemCount: 0,
      totalItems: 0,
      itemsPerPage: 20,
      totalPages: 0,
      currentPage: 1,
    },
  }),
}));

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
  type MockQueryBuilder,
} from '../../test/mocks';
import {
  createMockInvitation,
  createExpiredInvitation,
  resetInvitationFactory,
  createMockOrganization,
  resetOrganizationFactory,
  createMockUser,
  resetUserFactory,
  createMockMembership,
  resetMembershipFactory,
} from '../../test/factories';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { InvitationStatus } from './enums/invitation-status.enum';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { UsersService } from '../users/users.service';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { InvitationsService } from './invitations.service';

describe('InvitationsService', () => {
  let service: InvitationsService;
  let invitationRepository: MockRepository<OrganizationInvitation>;
  let mockMembershipsService: jest.Mocked<MembershipsService>;
  let mockOrganizationQuotaService: jest.Mocked<OrganizationQuotaService>;
  let mockMailService: jest.Mocked<MailService>;
  let mockUsersService: jest.Mocked<UsersService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    resetInvitationFactory();
    resetOrganizationFactory();
    resetUserFactory();
    resetMembershipFactory();

    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    invitationRepository = createMockRepository<OrganizationInvitation>();

    mockMembershipsService = {
      findByOrganizationAndEmail: jest.fn().mockResolvedValue(null),
      existsForUserInOrg: jest.fn().mockResolvedValue(false),
      create: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<MembershipsService>;

    mockOrganizationQuotaService = {
      canAddUser: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    mockMailService = {
      sendOrganizationInvitationEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MailService>;

    mockUsersService = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findById: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockConfigService = {
      get: jest.fn().mockReturnValue('http://localhost:5173'),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        { provide: getRepositoryToken(OrganizationInvitation), useValue: invitationRepository },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: OrganizationQuotaService, useValue: mockOrganizationQuotaService },
        { provide: MailService, useValue: mockMailService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<InvitationsService>(InvitationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const organizationId = 'org-1';
    const inviterId = 'user-inviter';
    const dto = {
      email: 'newuser@example.com',
      role: OrganizationRole.MEMBER as OrganizationRole.MEMBER,
    };

    let organization: ReturnType<typeof createMockOrganization>;
    let inviter: ReturnType<typeof createMockUser>;

    beforeEach(() => {
      organization = createMockOrganization({ id: organizationId, name: 'Test Org' });
      inviter = createMockUser({ id: inviterId });

      invitationRepository.findOne!.mockResolvedValue(null);

      const createdInvitation = createMockInvitation({
        id: 'invitation-new',
        email: dto.email,
        role: dto.role,
      });

      invitationRepository.create!.mockReturnValue(createdInvitation);
      invitationRepository.save!.mockResolvedValue(createdInvitation);
      mockUsersService.findById.mockResolvedValue(inviter);

      const fullInvitation = createMockInvitation({
        id: 'invitation-new',
        email: dto.email,
        role: dto.role,
        organization,
        invitedBy: inviter,
      });

      invitationRepository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(fullInvitation);
    });

    it('should create invitation with token/code, send email, and log audit', async () => {
      const result = await service.create(organizationId, inviterId, organization, dto);

      expect(result).toBeDefined();
      expect(result.email).toBe(dto.email);
      expect(invitationRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          organization: { id: organizationId },
          email: dto.email,
          role: OrganizationRole.MEMBER,
          token: expect.any(String),
          code: expect.any(String),
          expiresAt: expect.any(Date),
          invitedBy: { id: inviterId },
        }),
      );
      expect(invitationRepository.save).toHaveBeenCalled();
      expect(mockMailService.sendOrganizationInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({ email: dto.email }),
        organization.name,
        expect.any(String),
        expect.any(String),
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: inviterId,
          eventType: 'invitation.created',
          resourceType: 'invitation',
          status: 'success',
          metadata: expect.objectContaining({
            organizationId,
            organizationName: organization.name,
            invitedEmail: dto.email,
            role: OrganizationRole.MEMBER,
          }),
        }),
      );
    });

    it('should throw ForbiddenException when quota exceeded', async () => {
      mockOrganizationQuotaService.canAddUser.mockResolvedValueOnce(false);

      await expect(service.create(organizationId, inviterId, organization, dto)).rejects.toThrow(
        new ForbiddenException('User quota exceeded'),
      );

      expect(invitationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when user is already a member', async () => {
      const existingMembership = createMockMembership();
      mockMembershipsService.findByOrganizationAndEmail.mockResolvedValueOnce(
        existingMembership as never,
      );

      await expect(service.create(organizationId, inviterId, organization, dto)).rejects.toThrow(
        new ConflictException('User is already a member of this organization'),
      );

      expect(invitationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when pending invitation already exists', async () => {
      const existingInvitation = createMockInvitation({ email: dto.email });

      invitationRepository.findOne!.mockReset();
      invitationRepository.findOne!.mockResolvedValueOnce(existingInvitation);

      await expect(service.create(organizationId, inviterId, organization, dto)).rejects.toThrow(
        new ConflictException('An invitation is already pending for this email'),
      );

      expect(invitationRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return invitation with relations', async () => {
      const invitation = createMockInvitation();
      invitationRepository.findOne!.mockResolvedValue(invitation);

      const result = await service.findById('invitation-1');

      expect(result).toEqual(invitation);
      expect(invitationRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'invitation-1' },
        relations: ['invitedBy', 'acceptedBy', 'organization'],
      });
    });

    it('should throw NotFoundException when invitation not found', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Invitation not found'),
      );
    });
  });

  describe('findPendingByOrg', () => {
    it('should return pending invitations for organization', async () => {
      const invitations = [createMockInvitation(), createMockInvitation()];
      invitationRepository.find!.mockResolvedValue(invitations);

      const result = await service.findPendingByOrg('org-1');

      expect(result).toEqual(invitations);
      expect(invitationRepository.find).toHaveBeenCalledWith({
        where: {
          organization: { id: 'org-1' },
          status: InvitationStatus.PENDING,
        },
        relations: ['invitedBy', 'organization'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findByToken', () => {
    it('should return invitation when found by token', async () => {
      const invitation = createMockInvitation({ token: 'valid-token' });
      invitationRepository.findOne!.mockResolvedValue(invitation);

      const result = await service.findByToken('valid-token');

      expect(result).toEqual(invitation);
      expect(invitationRepository.findOne).toHaveBeenCalledWith({
        where: { token: 'valid-token', status: InvitationStatus.PENDING },
        relations: ['organization'],
      });
    });

    it('should return null when token not found', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByToken('invalid-token');

      expect(result).toBeNull();
    });
  });

  describe('findByCode', () => {
    it('should return invitation when found by code', async () => {
      const invitation = createMockInvitation({ code: 'ABCD-1234' });
      invitationRepository.findOne!.mockResolvedValue(invitation);

      const result = await service.findByCode('ABCD-1234');

      expect(result).toEqual(invitation);
      expect(invitationRepository.findOne).toHaveBeenCalledWith({
        where: { code: 'ABCD-1234', status: InvitationStatus.PENDING },
        relations: ['organization'],
      });
    });

    it('should return null when code not found', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByCode('XXXX-9999');

      expect(result).toBeNull();
    });
  });

  describe('accept', () => {
    let mockQueryRunner: Record<string, jest.Mock | Record<string, unknown>>;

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

      invitationRepository.manager = {
        connection: {
          createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        },
      } as any;
    });

    it('should validate token, create membership, update status, and log audit', async () => {
      const organization = createMockOrganization({ id: 'org-1' });
      const user = createMockUser({ id: 'user-1', email: 'invited@example.com' });
      const invitation = createMockInvitation({
        token: 'valid-token',
        email: 'invited@example.com',
        organization,
        role: OrganizationRole.MEMBER,
      });
      const membership = createMockMembership({ id: 'membership-1', user, organization });

      invitationRepository.findOne!.mockResolvedValueOnce(invitation);
      mockUsersService.findById.mockResolvedValue(user);
      mockMembershipsService.create.mockResolvedValue(membership as never);
      mockMembershipsService.findById.mockResolvedValue(membership as never);
      invitationRepository.update!.mockResolvedValue({ affected: 1 } as never);

      const result = await service.accept('valid-token', 'user-1');

      expect(result).toEqual(membership);
      expect(mockMembershipsService.create).toHaveBeenCalledWith(
        'org-1',
        'user-1',
        OrganizationRole.MEMBER,
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          eventType: 'invitation.accepted',
          resourceType: 'invitation',
          resourceId: invitation.id,
          status: 'success',
          metadata: expect.objectContaining({
            organizationId: 'org-1',
            role: OrganizationRole.MEMBER,
          }),
        }),
      );
    });

    it('should throw NotFoundException for invalid token', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      await expect(service.accept('invalid-token', 'user-1')).rejects.toThrow(
        new NotFoundException('Invalid or expired invitation'),
      );
    });

    it('should throw BadRequestException for expired invitation', async () => {
      const expiredInvitation = createExpiredInvitation({
        token: 'expired-token',
        organization: createMockOrganization({ id: 'org-1' }),
      });
      invitationRepository.findOne!.mockResolvedValueOnce(expiredInvitation);
      invitationRepository.update!.mockResolvedValue({ affected: 1 } as never);

      await expect(service.accept('expired-token', 'user-1')).rejects.toThrow(
        new BadRequestException('Invitation has expired'),
      );

      expect(invitationRepository.update).toHaveBeenCalledWith(expiredInvitation.id, {
        status: InvitationStatus.EXPIRED,
      });
    });

    it('should throw ForbiddenException for email mismatch', async () => {
      const organization = createMockOrganization({ id: 'org-1' });
      const invitation = createMockInvitation({
        token: 'valid-token',
        email: 'invited@example.com',
        organization,
      });
      const wrongUser = createMockUser({ id: 'user-1', email: 'different@example.com' });

      invitationRepository.findOne!.mockResolvedValueOnce(invitation);
      mockUsersService.findById.mockResolvedValue(wrongUser);

      await expect(service.accept('valid-token', 'user-1')).rejects.toThrow(
        new ForbiddenException('This invitation was sent to a different email address'),
      );
    });

    it('should throw ConflictException when user is already a member', async () => {
      const organization = createMockOrganization({ id: 'org-1' });
      const user = createMockUser({ id: 'user-1', email: 'invited@example.com' });
      const invitation = createMockInvitation({
        token: 'valid-token',
        email: 'invited@example.com',
        organization,
      });

      invitationRepository.findOne!.mockResolvedValueOnce(invitation);
      mockUsersService.findById.mockResolvedValue(user);
      mockMembershipsService.existsForUserInOrg.mockResolvedValueOnce(true);

      await expect(service.accept('valid-token', 'user-1')).rejects.toThrow(
        new ConflictException('You are already a member of this organization'),
      );
    });
  });

  describe('acceptByCode', () => {
    let mockQueryRunner: Record<string, jest.Mock | Record<string, unknown>>;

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

      invitationRepository.manager = {
        connection: {
          createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        },
      } as any;
    });

    it('should delegate to accept via findByCode', async () => {
      const organization = createMockOrganization({ id: 'org-1' });
      const user = createMockUser({ id: 'user-1', email: 'invited@example.com' });
      const invitation = createMockInvitation({
        token: 'token-for-code',
        code: 'ABCD-1234',
        email: 'invited@example.com',
        organization,
        role: OrganizationRole.MEMBER,
      });
      const membership = createMockMembership({ id: 'membership-1', user, organization });

      invitationRepository
        .findOne!.mockResolvedValueOnce(invitation)
        .mockResolvedValueOnce(invitation);

      mockUsersService.findById.mockResolvedValue(user);
      mockMembershipsService.create.mockResolvedValue(membership as never);
      mockMembershipsService.findById.mockResolvedValue(membership as never);

      const result = await service.acceptByCode('ABCD-1234', 'user-1');

      expect(result).toEqual(membership);
      expect(mockMembershipsService.create).toHaveBeenCalledWith(
        'org-1',
        'user-1',
        OrganizationRole.MEMBER,
      );
    });

    it('should throw NotFoundException for invalid code', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      await expect(service.acceptByCode('XXXX-9999', 'user-1')).rejects.toThrow(
        new NotFoundException('Invalid or expired invitation code'),
      );
    });
  });

  describe('revoke', () => {
    it('should update status to REVOKED and log audit', async () => {
      const invitation = createMockInvitation({
        id: 'invitation-1',
        email: 'invited@example.com',
        status: InvitationStatus.PENDING,
      });
      invitationRepository.findOne!.mockResolvedValue(invitation);
      invitationRepository.update!.mockResolvedValue({ affected: 1 } as never);

      await service.revoke('invitation-1', 'org-1', 'actor-1');

      expect(invitationRepository.update).toHaveBeenCalledWith('invitation-1', {
        status: InvitationStatus.REVOKED,
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'actor-1',
          eventType: 'invitation.revoked',
          resourceType: 'invitation',
          resourceId: 'invitation-1',
          status: 'success',
          metadata: expect.objectContaining({
            organizationId: 'org-1',
            invitedEmail: invitation.email,
          }),
        }),
      );
    });

    it('should throw NotFoundException for non-pending invitation', async () => {
      invitationRepository.findOne!.mockResolvedValue(null);

      await expect(service.revoke('invitation-1', 'org-1', 'actor-1')).rejects.toThrow(
        new NotFoundException('Invitation not found or already processed'),
      );

      expect(invitationRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('findPendingByOrgPaginated', () => {
    let mockQueryBuilder: MockQueryBuilder<OrganizationInvitation>;

    beforeEach(() => {
      mockQueryBuilder = createMockQueryBuilder<OrganizationInvitation>();
      invitationRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should return paginated pending invitations with default params', async () => {
      const invitations = [createMockInvitation(), createMockInvitation()];
      (paginate as jest.Mock).mockResolvedValue({
        items: invitations,
        meta: {
          itemCount: 2,
          totalItems: 2,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      });

      const result = await service.findPendingByOrgPaginated('org-1', {
        page: 1,
        limit: 20,
      });

      expect(result.items).toEqual(invitations);
      expect(result.meta.totalItems).toBe(2);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'invitation.organizationId = :organizationId',
        { organizationId: 'org-1' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('invitation.status = :status', {
        status: InvitationStatus.PENDING,
      });
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'invitation.invitedBy',
        'invitedBy',
      );
      expect(paginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
    });

    it('should apply email search filter', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findPendingByOrgPaginated('org-1', {
        page: 1,
        limit: 20,
        search: 'john@example.com',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'LOWER(invitation.email) LIKE :search',
        { search: '%john@example.com%' },
      );
    });

    it('should sort ASC by createdAt', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findPendingByOrgPaginated('org-1', {
        page: 1,
        limit: 20,
        sort: 'created_at' as never,
        order: 'asc' as never,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('invitation.createdAt', 'ASC');
    });

    it('should sort DESC by createdAt', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findPendingByOrgPaginated('org-1', {
        page: 1,
        limit: 20,
        sort: 'created_at' as never,
        order: 'desc' as never,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('invitation.createdAt', 'DESC');
    });

    it('should return empty results', async () => {
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      const result = await service.findPendingByOrgPaginated('org-1', {
        page: 1,
        limit: 20,
      });

      expect(result.items).toEqual([]);
      expect(result.meta.totalItems).toBe(0);
      expect(result.meta.itemCount).toBe(0);
    });
  });

  describe('getInvitationCode', () => {
    it('should return the invitation code', async () => {
      const invitation = createMockInvitation({
        id: 'invitation-1',
        code: 'ABCD-5678',
        status: InvitationStatus.PENDING,
      });
      invitationRepository.findOne!.mockResolvedValue(invitation);

      const result = await service.getInvitationCode('invitation-1', 'org-1');

      expect(result).toBe('ABCD-5678');
      expect(invitationRepository.findOne).toHaveBeenCalledWith({
        where: {
          id: 'invitation-1',
          organization: { id: 'org-1' },
          status: InvitationStatus.PENDING,
        },
      });
    });
  });

  describe('getInvitationLink', () => {
    it('should return URL with token', async () => {
      const invitation = createMockInvitation({
        id: 'invitation-1',
        token: 'abc123token',
        status: InvitationStatus.PENDING,
      });
      invitationRepository.findOne!.mockResolvedValue(invitation);

      const result = await service.getInvitationLink('invitation-1', 'org-1');

      expect(result).toBe('http://localhost:5173/invitations/accept?token=abc123token');
      expect(mockConfigService.get).toHaveBeenCalledWith('API_DASHBOARD_URL');
      expect(invitationRepository.findOne).toHaveBeenCalledWith({
        where: {
          id: 'invitation-1',
          organization: { id: 'org-1' },
          status: InvitationStatus.PENDING,
        },
      });
    });
  });
});
