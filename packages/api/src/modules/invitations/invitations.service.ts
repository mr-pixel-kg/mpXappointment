import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { MailService } from '../mail/mail.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { Organization } from '../organizations/entities/organization.entity';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { UsersService } from '../users/users.service';
import {
  INVITATION_EXPIRY_DAYS,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  INVITE_CODE_SEGMENT_LENGTH,
  INVITE_CODE_SEPARATOR,
} from './constants/invitation.constants';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { InvitationQueryDto, InvitationSortField } from './dto/invitation-query.dto';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { InvitationStatus } from './enums/invitation-status.enum';
import { User } from '../users/entities/user.entity';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(OrganizationInvitation)
    private readonly invitationRepository: Repository<OrganizationInvitation>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly organizationQuotaService: OrganizationQuotaService,
    private readonly mailService: MailService,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService,
  ) {}

  async create(
    organizationId: string,
    inviterId: string,
    organization: Organization,
    dto: CreateInvitationDto,
  ): Promise<OrganizationInvitation> {
    const canAddUser = await this.organizationQuotaService.canAddUser(organizationId);
    if (!canAddUser) {
      throw new ForbiddenException('User quota exceeded');
    }

    const existingMembership = await this.membershipsService.findByOrganizationAndEmail(
      organizationId,
      dto.email,
    );

    if (existingMembership) {
      throw new ConflictException('User is already a member of this organization');
    }

    const existingInvitation = await this.invitationRepository.findOne({
      where: {
        organization: { id: organizationId },
        email: dto.email.toLowerCase(),
        status: InvitationStatus.PENDING,
      },
    });

    if (existingInvitation) {
      throw new ConflictException('An invitation is already pending for this email');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const code = await this.generateUniqueInviteCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITATION_EXPIRY_DAYS);

    const invitation = this.invitationRepository.create({
      organization: { id: organizationId } as Organization,
      email: dto.email.toLowerCase(),
      role: dto.role || OrganizationRole.MEMBER,
      token,
      code,
      expiresAt,
      invitedBy: { id: inviterId } as User,
    });

    const savedInvitation = await this.invitationRepository.save(invitation);

    const existingUser = await this.usersService.findByEmail(dto.email).catch(() => null);
    const inviter = await this.usersService.findById(inviterId);

    this.mailService
      .sendOrganizationInvitationEmail(
        { email: dto.email, firstName: existingUser?.firstName, language: inviter?.language },
        organization.name,
        token,
        code,
      )
      .catch((error: Error) => {
        this.logger.error(`Failed to send invitation email: ${error.message}`, error.stack);
      });

    this.logger.debug(
      `Invitation created: ${savedInvitation.id} for ${dto.email} to org: ${organizationId}`,
    );

    this.auditService.log({
      actorId: inviterId,
      actorType: ActorType.USER,
      eventType: EventTypes.INVITATION.CREATED,
      resourceType: 'invitation',
      resourceId: savedInvitation.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        organizationName: organization.name,
        invitedEmail: dto.email,
        role: dto.role || OrganizationRole.MEMBER,
      },
    });

    return this.findById(savedInvitation.id);
  }

  async findById(invitationId: string): Promise<OrganizationInvitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
      relations: ['invitedBy', 'acceptedBy', 'organization'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    return invitation;
  }

  async findPendingByOrg(organizationId: string): Promise<OrganizationInvitation[]> {
    return this.invitationRepository.find({
      where: {
        organization: { id: organizationId },
        status: InvitationStatus.PENDING,
      },
      relations: ['invitedBy', 'organization'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByToken(token: string): Promise<OrganizationInvitation | null> {
    return this.invitationRepository.findOne({
      where: { token, status: InvitationStatus.PENDING },
      relations: ['organization'],
    });
  }

  async findByCode(code: string): Promise<OrganizationInvitation | null> {
    const normalizedCode = this.normalizeInviteCode(code);
    return this.invitationRepository.findOne({
      where: { code: normalizedCode, status: InvitationStatus.PENDING },
      relations: ['organization'],
    });
  }

  async accept(token: string, userId: string): Promise<Membership> {
    const invitation = await this.findByToken(token);

    if (!invitation) {
      throw new NotFoundException('Invalid or expired invitation');
    }

    if (invitation.expiresAt < new Date()) {
      await this.invitationRepository.update(invitation.id, {
        status: InvitationStatus.EXPIRED,
      });
      throw new BadRequestException('Invitation has expired');
    }

    const user = await this.usersService.findById(userId);
    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new ForbiddenException('This invitation was sent to a different email address');
    }

    const organizationId = invitation.organization.id;

    const existingMembership = await this.membershipsService.existsForUserInOrg(
      userId,
      organizationId,
    );

    if (existingMembership) {
      throw new ConflictException('You are already a member of this organization');
    }

    const canAddUser = await this.organizationQuotaService.canAddUser(organizationId);
    if (!canAddUser) {
      throw new ForbiddenException('User quota exceeded');
    }

    const queryRunner = this.invitationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let membership: Membership;

    try {
      membership = await this.membershipsService.create(organizationId, userId, invitation.role);

      await queryRunner.manager
        .createQueryBuilder()
        .update(OrganizationInvitation)
        .set({
          status: InvitationStatus.ACCEPTED,
          acceptedBy: { id: userId } as User,
          acceptedAt: new Date(),
        })
        .where('id = :id', { id: invitation.id })
        .execute();

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to accept invitation: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(
      `Invitation accepted: ${invitation.id} by user: ${userId} for org: ${organizationId}`,
    );

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.INVITATION.ACCEPTED,
      resourceType: 'invitation',
      resourceId: invitation.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        role: invitation.role,
      },
    });

    return this.membershipsService.findById(membership.id);
  }

  async acceptByCode(code: string, userId: string): Promise<Membership> {
    const invitation = await this.findByCode(code);

    if (!invitation) {
      throw new NotFoundException('Invalid or expired invitation code');
    }

    return this.accept(invitation.token, userId);
  }

  async revoke(invitationId: string, organizationId: string, actorId: string): Promise<void> {
    const invitation = await this.invitationRepository.findOne({
      where: {
        id: invitationId,
        organization: { id: organizationId },
        status: InvitationStatus.PENDING,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found or already processed');
    }

    await this.invitationRepository.update(invitationId, {
      status: InvitationStatus.REVOKED,
    });

    this.logger.debug(`Invitation revoked: ${invitationId}`);

    this.auditService.log({
      actorId,
      actorType: ActorType.USER,
      eventType: EventTypes.INVITATION.REVOKED,
      resourceType: 'invitation',
      resourceId: invitationId,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        invitedEmail: invitation.email,
      },
    });
  }

  async findPendingByOrgPaginated(
    organizationId: string,
    query: InvitationQueryDto,
  ): Promise<Pagination<OrganizationInvitation>> {
    const {
      page = 1,
      limit = 20,
      sort = InvitationSortField.CREATED_AT,
      order = SortOrder.DESC,
      search,
    } = query;

    const queryBuilder = this.invitationRepository
      .createQueryBuilder('invitation')
      .leftJoinAndSelect('invitation.invitedBy', 'invitedBy')
      .where('invitation.organizationId = :organizationId', { organizationId })
      .andWhere('invitation.status = :status', { status: InvitationStatus.PENDING });

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere('LOWER(invitation.email) LIKE :search', { search: searchTerm });
    }

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    return paginate<OrganizationInvitation>(queryBuilder, { page, limit });
  }

  async getInvitationCode(invitationId: string, organizationId: string): Promise<string> {
    const invitation = await this.invitationRepository.findOne({
      where: {
        id: invitationId,
        organization: { id: organizationId },
        status: InvitationStatus.PENDING,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found or not pending');
    }

    return invitation.code;
  }

  async getInvitationLink(invitationId: string, organizationId: string): Promise<string> {
    const invitation = await this.invitationRepository.findOne({
      where: {
        id: invitationId,
        organization: { id: organizationId },
        status: InvitationStatus.PENDING,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found or not pending');
    }

    const webUrl = this.configService.get<string>('API_DASHBOARD_URL');
    return `${webUrl}/invitations/accept?token=${invitation.token}`;
  }

  private getSortField(sort: InvitationSortField): string {
    switch (sort) {
      case InvitationSortField.EMAIL:
        return 'invitation.email';
      case InvitationSortField.EXPIRES_AT:
        return 'invitation.expiresAt';
      case InvitationSortField.CREATED_AT:
      default:
        return 'invitation.createdAt';
    }
  }

  private generateInviteCode(): string {
    const bytes = crypto.randomBytes(INVITE_CODE_LENGTH);
    let code = '';

    for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
      code += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
      if (i === INVITE_CODE_SEGMENT_LENGTH - 1) {
        code += INVITE_CODE_SEPARATOR;
      }
    }

    return code;
  }

  private async generateUniqueInviteCode(maxRetries = 5): Promise<string> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const code = this.generateInviteCode();
      const existing = await this.invitationRepository.findOne({
        where: { code, status: InvitationStatus.PENDING },
      });

      if (!existing) {
        return code;
      }

      this.logger.warn(`Invite code collision on attempt ${attempt + 1}: ${code}`);
    }

    throw new Error('Failed to generate unique invite code after maximum retries');
  }

  private normalizeInviteCode(code: string): string {
    const cleaned = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length === INVITE_CODE_LENGTH) {
      return `${cleaned.slice(0, INVITE_CODE_SEGMENT_LENGTH)}${INVITE_CODE_SEPARATOR}${cleaned.slice(INVITE_CODE_SEGMENT_LENGTH)}`;
    }
    return code.toUpperCase();
  }
}
