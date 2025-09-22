import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryRunner, Repository } from 'typeorm';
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

@Injectable()
export class MembershipsService {
  private readonly logger = new Logger(MembershipsService.name);

  constructor(
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findOne(id: string): Promise<Membership> {
    return this.membershipRepo.findOneOrFail({
      where: { id },
      relations: ['user', 'organization', 'invitedBy'],
    });
  }

  async inviteUserToOrganization(
    user: User,
    organization: Organization,
    role: MembershipRole,
    invitedById: string,
  ): Promise<Membership> {
    if (role === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot invite users as owners');
    }

    const existing = await this.findMembershipByIds(user.id, organization.id);

    if (existing?.isActive) {
      throw new ConflictException(
        'User is already a member of this organization',
      );
    }
    if (existing?.isPending) {
      throw new ConflictException('User already has a pending invitation');
    }

    const newMembership = this.membershipRepo.create({
      user: user,
      organization: organization,
      role,
      status: MembershipStatus.PENDING,
      invitedBy: { id: invitedById },
    });

    if (newMembership) {
      const NotificationDtoInvite = new CreateNotificationDto();
      NotificationDtoInvite.title = `You got invited to Organization ${organization.name}`;
      NotificationDtoInvite.message = `Somebody in the organization ${organization.name} invited you to be also a member of it with the role ${newMembership.role}`;
      NotificationDtoInvite.type = NotificationType.INVITE;
      NotificationDtoInvite.payload = {
        organizationId: organization.id,
      };
      NotificationDtoInvite.priority = NotificationPriority.NORMAL;
      await this.notificationsService.createNotification(
        NotificationDtoInvite,
        user,
      );
    }

    return this.membershipRepo.save(newMembership);
  }

  async acceptInvitation(
    userId: string,
    organizationId: string,
  ): Promise<Membership> {
    const membership = await this.membershipRepo.findOneBy({
      user: { id: userId },
      organization: { id: organizationId },
      status: MembershipStatus.PENDING,
    });

    if (!membership) throw new NotFoundException('No pending invitation found');
    membership.status = MembershipStatus.ACTIVE;
    membership.acceptedAt = new Date();

    this.logger.log(
      `User ${userId} accepted invitation for organization ${organizationId}`,
    );
    return this.membershipRepo.save(membership);
  }

  async rejectInvitation(
    userId: string,
    organizationId: string,
  ): Promise<void> {
    const membership = await this.membershipRepo.findOneBy({
      user: { id: userId },
      organization: { id: organizationId },
      status: MembershipStatus.PENDING,
    });

    if (!membership) throw new NotFoundException('No pending invitation found');

    membership.status = MembershipStatus.REJECTED;
    await this.membershipRepo.save(membership);

    this.logger.log(
      `User ${userId} rejected invitation for organization ${organizationId}`,
    );
  }

  async removeMember(userId: string, organizationId: string): Promise<void> {
    const { affected } = await this.membershipRepo.delete({
      user: { id: userId },
      organization: { id: organizationId },
    });

    if (!affected) throw new NotFoundException('Membership not found');

    this.logger.log(
      `Removed user ${userId} from organization ${organizationId}`,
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
    if (!membership) throw new NotFoundException('Active membership not found');
    if (membership.role === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot update role of an owner');
    }
    membership.role = newRole;

    this.logger.log(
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
    if (!newOwner)
      throw new NotFoundException('New owner membership not found');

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
      .where('organization.id = :organizationId', { organizationId });

    return paginate(query, qb, {
      sortableColumns: ['createdAt', 'role', 'status'],
      searchableColumns: ['user.firstName', 'user.lastName', 'user.email'],
      defaultSortBy: [
        ['role', 'ASC'],
        ['createdAt', 'ASC'],
      ],
    });
  }

  async getOrganizationsForUser(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<{
    data: Membership[];
    total: number;
    page: number;
    limit: number;
  }> {
    const qb = this.membershipRepo
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.organization', 'organization')
      .where('membership.user_id = :userId', { userId })
      .andWhere('membership.status = :status', {
        status: MembershipStatus.ACTIVE,
      })
      .andWhere('organization.is_active = true')
      .orderBy('membership.created_at', 'DESC');

    const total = await qb.getCount();

    const data = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  async findMembershipByIds(
    userId: string,
    organizationId: string,
  ): Promise<Membership | null> {
    return this.membershipRepo.findOne({
      where: { user: { id: userId }, organization: { id: organizationId } },
      relations: ['user', 'organization'],
    });
  }

  async getPrivilegedMembers(organizationId: string): Promise<Membership[]> {
    return this.membershipRepo.find({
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
  }

  async findActiveMembership(
    userId: string,
    organizationId: string,
  ): Promise<Membership | null> {
    return this.membershipRepo.findOne({
      where: {
        user: { id: userId },
        organization: { id: organizationId },
        status: MembershipStatus.ACTIVE,
      },
      relations: ['user', 'organization'],
    });
  }
}
