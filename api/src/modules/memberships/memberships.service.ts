import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, QueryRunner, Repository } from 'typeorm';
import { Membership } from './entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { MembershipRole } from './enums/membership-role.enum';
import { MembershipStatus } from './enums/membership-status.enum';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { NotificationsService } from '@/modules/notifications/notifications.service';
import { CreateNotificationDto } from '@/modules/notifications/dto/create-notification.dto';
import {
  NotificationPriority,
  NotificationType,
} from '@/modules/notifications/entities/notification.entity';
import { InviteToken } from '@/modules/memberships/entities/invite-token.entity';
import { MailService } from '@/mail/mail.service';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '@/modules/users/users.service';

@Injectable()
export class MembershipsService {
  constructor(
    @InjectPinoLogger(MembershipsService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    @InjectRepository(InviteToken)
    private readonly inviteTokenRepo: Repository<InviteToken>,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
  ) {}

  async findOne(id: string): Promise<Membership> {
    return this.membershipRepo.findOneOrFail({
      where: { id },
      relations: ['user', 'organization', 'invitedBy'],
    });
  }

  async validateInviteIdentifier(
    userId: string,
    identifier: string,
  ): Promise<{
    valid: boolean;
    organizationId?: string;
    organizationName?: string;
    membershipId?: string;
    role?: MembershipRole;
    error?: string;
  }> {
    try {
      const membership = await this.membershipRepo.findOne({
        where: {
          id: identifier,
          user: { id: userId },
          status: MembershipStatus.PENDING,
        },
        relations: ['organization'],
      });

      if (membership) {
        return {
          valid: true,
          membershipId: membership.id,
          organizationId: membership.organization.id,
          organizationName: membership.organization.name,
          role: membership.role,
        };
      }

      const inviteToken = await this.inviteTokenRepo.findOne({
        where: { token: identifier },
        relations: ['membership', 'membership.organization'],
      });

      if (!inviteToken) {
        return { valid: false, error: 'No pending invitation found' };
      }

      if (inviteToken.isExpired) {
        return { valid: false, error: 'Invitation token has expired' };
      }

      return {
        valid: true,
        organizationId: inviteToken.membership.organization.id,
        organizationName: inviteToken.membership.organization.name,
      };
    } catch {
      return { valid: false, error: 'Failed to validate invitation' };
    }
  }

  private async checkExistingMembership(
    email: string,
    organizationId: string,
    user: User | null,
  ): Promise<void> {
    if (user) {
      const membership = await this.membershipRepo.findOne({
        where: {
          user: { id: user.id },
          organization: { id: organizationId },
        },
      });

      if (membership?.isActive) {
        throw new ConflictException(
          'User is already a member of this organization',
        );
      }
      if (membership?.isPending) {
        throw new ConflictException('User already has a pending invitation');
      }
    } else {
      const existingInvite = await this.inviteTokenRepo.findOne({
        where: {
          email,
          membership: { organization: { id: organizationId } },
        },
        relations: ['membership'],
      });

      if (existingInvite) {
        throw new ConflictException(
          'An invitation has already been sent to this email',
        );
      }
    }
  }

  async inviteMember(
    email: string,
    organization: Organization,
    role: MembershipRole,
    invitedBy: User,
  ): Promise<Membership> {
    if (role === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot invite users as owners');
    }

    const existingUser = await this.usersService.findByEmail(email);
    await this.checkExistingMembership(email, organization.id, existingUser);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const membership = queryRunner.manager.create(Membership, {
        user: existingUser || null,
        organization,
        role,
        status: MembershipStatus.PENDING,
        invitedBy,
      });

      await queryRunner.manager.save(membership);

      if (existingUser) {
        await this.sendInvite(
          email,
          organization,
          role,
          invitedBy,
          membership.id,
          existingUser,
        );
      } else {
        const inviteToken = queryRunner.manager.create(InviteToken, {
          email,
          membership,
        });
        await queryRunner.manager.save(inviteToken);
        await this.sendInvite(
          email,
          organization,
          role,
          invitedBy,
          inviteToken.token,
        );
      }

      await queryRunner.commitTransaction();
      return membership;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async acceptInvitation(
    user: User,
    organizationId: string,
    identifier: string,
  ): Promise<Membership> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let membership: Membership | null = null;
      let tokenToRemove: InviteToken | null = null;

      if (identifier) {
        membership = await queryRunner.manager.findOne(Membership, {
          where: {
            id: identifier,
            user: { id: user.id },
            organization: { id: organizationId },
            status: MembershipStatus.PENDING,
          },
        });

        if (!membership) {
          const inviteToken = await queryRunner.manager.findOne(InviteToken, {
            where: { token: identifier },
            relations: ['membership', 'membership.organization'],
          });

          if (!inviteToken) {
            throw new NotFoundException('No pending invitation found');
          }

          if (inviteToken.isExpired) {
            throw new BadRequestException('Invitation token has expired');
          }

          if (inviteToken.email !== user.email) {
            throw new BadRequestException(
              'This invitation was sent to a different email address',
            );
          }

          if (inviteToken.membership.organization.id !== organizationId) {
            throw new BadRequestException(
              'Token does not match the organization',
            );
          }

          membership = inviteToken.membership;
          tokenToRemove = inviteToken;
        }
      } else {
        membership = await queryRunner.manager.findOne(Membership, {
          where: {
            user: { id: user.id },
            organization: { id: organizationId },
            status: MembershipStatus.PENDING,
          },
        });
      }

      if (!membership) {
        throw new NotFoundException('No pending invitation found');
      }

      if (tokenToRemove) {
        membership.user = user;
      }

      membership.status = MembershipStatus.ACTIVE;
      membership.acceptedAt = new Date();

      await queryRunner.manager.save(membership);

      if (tokenToRemove) {
        await queryRunner.manager.remove(tokenToRemove);
      }

      await queryRunner.commitTransaction();

      this.logger.info(
        `User ${user.id} accepted invitation for organization ${organizationId}`,
      );

      return membership;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async rejectInvitation(
    userId: string,
    organizationId: string,
    identifier?: string,
  ): Promise<void> {
    let membership: Membership | null = null;

    if (identifier) {
      membership = await this.membershipRepo.findOne({
        where: {
          id: identifier,
          user: { id: userId },
          organization: { id: organizationId },
          status: MembershipStatus.PENDING,
        },
      });

      if (!membership) {
        const inviteToken = await this.inviteTokenRepo.findOne({
          where: { token: identifier },
          relations: ['membership', 'membership.organization'],
        });

        if (
          inviteToken &&
          inviteToken.membership.organization.id === organizationId
        ) {
          membership = inviteToken.membership;
        }
      }
    } else {
      membership = await this.membershipRepo.findOne({
        where: {
          user: { id: userId },
          organization: { id: organizationId },
          status: MembershipStatus.PENDING,
        },
      });
    }

    if (!membership) {
      throw new NotFoundException('No pending invitation found');
    }

    membership.status = MembershipStatus.REJECTED;
    await this.membershipRepo.save(membership);

    this.logger.info(
      `User ${userId} rejected invitation for organization ${organizationId}`,
    );
  }

  async removeMember(
    membershipId: string,
    currentUserId: string,
    organizationId: string,
  ): Promise<void> {
    const membership = await this.membershipRepo.findOne({
      where: {
        id: membershipId,
        organization: { id: organizationId },
      },
      relations: ['user', 'organization', 'inviteToken'],
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    if (membership.user && membership.user.id === currentUserId) {
      throw new BadRequestException('You cannot remove yourself');
    }

    const { affected } = await this.membershipRepo.delete({
      id: membershipId,
      organization: { id: organizationId },
    });

    if (!affected) {
      throw new NotFoundException('Membership not found');
    }

    const memberInfo = membership.user
      ? `user ${membership.user.id}`
      : `invited member ${membership.inviteToken?.email || 'unknown'}`;

    this.logger.info(
      `Removed ${memberInfo} from organization ${organizationId} (membership ID: ${membershipId})`,
    );
  }

  async updateMemberRole(
    userId: string,
    organizationId: string,
    newRole: MembershipRole,
  ): Promise<Membership> {
    if (newRole === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot assign owner role directly');
    }

    const membership = await this.findActiveMembership(userId, organizationId);
    if (!membership) {
      throw new NotFoundException('Active membership not found');
    }

    if (membership.role === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot update role of an owner');
    }

    membership.role = newRole;

    this.logger.info(
      `Updated user ${userId} role to ${newRole} in organization ${organizationId}`,
    );

    return this.membershipRepo.save(membership);
  }

  async transferOwnership(
    currentOwnerId: string,
    newOwnerId: string,
    organizationId: string,
    queryRunner?: QueryRunner,
  ): Promise<void> {
    const repo =
      queryRunner?.manager.getRepository(Membership) || this.membershipRepo;

    const [currentOwner, newOwner] = await Promise.all([
      repo.findOneBy({
        user: { id: currentOwnerId },
        organization: { id: organizationId },
        status: MembershipStatus.ACTIVE,
      }),
      repo.findOneBy({
        user: { id: newOwnerId },
        organization: { id: organizationId },
        status: MembershipStatus.ACTIVE,
      }),
    ]);

    if (!currentOwner || currentOwner.role !== MembershipRole.OWNER) {
      throw new NotFoundException('Current owner membership not found');
    }

    if (!newOwner) {
      throw new NotFoundException('New owner membership not found');
    }

    currentOwner.role = MembershipRole.ADMIN;
    newOwner.role = MembershipRole.OWNER;

    await repo.save([currentOwner, newOwner]);
  }

  async getMembersForOrganization(
    organizationId: string,
    query: PaginateQuery,
  ): Promise<Paginated<Membership>> {
    const qb = this.membershipRepo
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.user', 'user')
      .leftJoinAndSelect('user.profilePicture', 'profilePicture')
      .leftJoinAndSelect('membership.organization', 'organization')
      .leftJoinAndSelect('membership.invitedBy', 'invitedBy')
      .leftJoinAndSelect('membership.inviteToken', 'inviteToken')
      .where('organization.id = :organizationId', { organizationId });

    return paginate(query, qb, {
      sortableColumns: ['createdAt', 'role', 'status'],
      searchableColumns: [
        'user.firstName',
        'user.lastName',
        'user.email',
        'inviteToken.email',
      ],
      defaultSortBy: [
        ['role', 'ASC'],
        ['createdAt', 'ASC'],
      ],
    });
  }

  async getPrivilegedMembers(organizationId: string): Promise<Membership[]> {
    const memberships = await this.membershipRepo.find({
      where: {
        organization: { id: organizationId },
        status: MembershipStatus.ACTIVE,
        role: In([MembershipRole.OWNER, MembershipRole.ADMIN]),
      },
      relations: ['user'],
      order: {
        role: 'ASC',
        createdAt: 'ASC',
      },
    });

    return memberships.filter((membership) => membership.user !== null);
  }

  async findActiveMembership(
    userId: string,
    organizationId: string,
  ): Promise<Membership | null> {
    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: userId },
        organization: { id: organizationId },
        status: MembershipStatus.ACTIVE,
      },
      relations: ['user', 'organization'],
    });

    return membership && membership.user ? membership : null;
  }

  private async sendInvite(
    email: string,
    organization: Organization,
    role: MembershipRole,
    inviter: User,
    identifier: string,
    user?: User,
  ): Promise<void> {
    if (user) {
      const notificationDto = new CreateNotificationDto();
      notificationDto.title = `You got invited to Organization ${organization.name}`;
      notificationDto.message = `You have been invited to join ${organization.name} with the role ${role}`;
      notificationDto.type = NotificationType.INVITE;
      notificationDto.payload = { organizationId: organization.id };
      notificationDto.priority = NotificationPriority.NORMAL;

      await this.notificationsService.createNotification(notificationDto, user);
    }

    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const inviteUrl = `${webUrl}/invite/${identifier}`;

    let expiresAt: Date | undefined;
    if (!user) {
      const inviteToken = await this.inviteTokenRepo.findOne({
        where: { token: identifier },
      });
      expiresAt = inviteToken?.expiresAt;
    }

    await this.mailService.sendMemberInvited(
      user ? { name: `${user.firstName} ${user.lastName}`, email } : { email },
      {
        firstName: inviter.firstName,
        lastName: inviter.lastName,
        email: inviter.email,
      },
      {
        name: organization.name,
      },
      role,
      inviteUrl,
      expiresAt,
    );
  }
}
