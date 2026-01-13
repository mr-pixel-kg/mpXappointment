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
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { MailService } from '../mail/mail.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { Organization } from '../organizations/entities/organization.entity';
import { UsersService } from '../users/users.service';
import { INVITATION_EXPIRY_DAYS } from './constants/invitation.constants';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { InvitationQueryDto, InvitationSortField } from './dto/invitation-query.dto';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { InvitationStatus } from './enums/invitation-status.enum';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(OrganizationInvitation)
    private readonly invitationRepository: Repository<OrganizationInvitation>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly mailService: MailService,
    private readonly usersService: UsersService,
  ) {}

  async create(
    organizationId: string,
    inviterId: string,
    organization: Organization,
    dto: CreateInvitationDto,
  ): Promise<OrganizationInvitation> {
    const existingMembership = await this.membershipsService.findByOrganizationAndEmail(
      organizationId,
      dto.email,
    );

    if (existingMembership) {
      throw new ConflictException('User is already a member of this organization');
    }

    const existingInvitation = await this.invitationRepository.findOne({
      where: {
        organizationId,
        email: dto.email.toLowerCase(),
        status: InvitationStatus.PENDING,
      },
    });

    if (existingInvitation) {
      throw new ConflictException('An invitation is already pending for this email');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITATION_EXPIRY_DAYS);

    const invitation = this.invitationRepository.create({
      organizationId,
      email: dto.email.toLowerCase(),
      role: dto.role || OrganizationRole.MEMBER,
      token,
      expiresAt,
      invitedById: inviterId,
    });

    const savedInvitation = await this.invitationRepository.save(invitation);

    this.mailService
      .sendOrganizationInvitationEmail({ email: dto.email }, organization.name, token)
      .catch((error: Error) => {
        this.logger.error(`Failed to send invitation email: ${error.message}`, error.stack);
      });

    this.logger.log(
      `Invitation created: ${savedInvitation.id} for ${dto.email} to org: ${organizationId}`,
    );

    return this.findById(savedInvitation.id);
  }

  async findById(invitationId: string): Promise<OrganizationInvitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
      relations: ['invitedBy', 'acceptedBy'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    return invitation;
  }

  async findPendingByOrg(organizationId: string): Promise<OrganizationInvitation[]> {
    return this.invitationRepository.find({
      where: {
        organizationId,
        status: InvitationStatus.PENDING,
      },
      relations: ['invitedBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByToken(token: string): Promise<OrganizationInvitation | null> {
    return this.invitationRepository.findOne({
      where: { token, status: InvitationStatus.PENDING },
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

    const existingMembership = await this.membershipsService.existsForUserInOrg(
      userId,
      invitation.organizationId,
    );

    if (existingMembership) {
      throw new ConflictException('You are already a member of this organization');
    }

    const queryRunner = this.invitationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const membership = await this.membershipsService.create(
        invitation.organizationId,
        userId,
        invitation.role,
      );

      await queryRunner.manager.update(OrganizationInvitation, invitation.id, {
        status: InvitationStatus.ACCEPTED,
        acceptedById: userId,
        acceptedAt: new Date(),
      });

      await queryRunner.commitTransaction();

      this.logger.log(
        `Invitation accepted: ${invitation.id} by user: ${userId} for org: ${invitation.organizationId}`,
      );

      return this.membershipsService.findById(membership.id);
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
  }

  async revoke(invitationId: string, organizationId: string): Promise<void> {
    const invitation = await this.invitationRepository.findOne({
      where: {
        id: invitationId,
        organizationId,
        status: InvitationStatus.PENDING,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found or already processed');
    }

    await this.invitationRepository.update(invitationId, {
      status: InvitationStatus.REVOKED,
    });

    this.logger.log(`Invitation revoked: ${invitationId}`);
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
    } = query;

    const queryBuilder = this.invitationRepository
      .createQueryBuilder('invitation')
      .leftJoinAndSelect('invitation.invitedBy', 'invitedBy')
      .where('invitation.organizationId = :organizationId', { organizationId })
      .andWhere('invitation.status = :status', { status: InvitationStatus.PENDING });

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    return paginate<OrganizationInvitation>(queryBuilder, { page, limit });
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
}
