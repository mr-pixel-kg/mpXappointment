import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { Membership } from './entities/membership.entity';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { MembershipQueryDto, MembershipSortField } from './dto/membership-query.dto';
import {
  OrganizationQueryDto,
  OrganizationSortField,
} from '../organizations/dto/organization-query.dto';

@Injectable()
export class MembershipsService {
  private readonly logger = new Logger(MembershipsService.name);

  constructor(
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
  ) {}

  async findByUserAndOrg(userId: string, organizationId: string): Promise<Membership | null> {
    return this.membershipRepository.findOne({
      where: { userId, organizationId },
    });
  }

  async findByUser(userId: string): Promise<Membership[]> {
    return this.membershipRepository.find({
      where: { userId },
      relations: ['organization'],
    });
  }

  async findByOrganization(organizationId: string): Promise<Membership[]> {
    return this.membershipRepository.find({
      where: { organizationId },
      relations: ['user'],
      order: {
        role: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  async findById(membershipId: string): Promise<Membership> {
    const membership = await this.membershipRepository.findOne({
      where: { id: membershipId },
      relations: ['user'],
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    return membership;
  }

  async updateRole(
    organizationId: string,
    membershipId: string,
    newRole: OrganizationRole,
    actorMembership: Membership,
  ): Promise<Membership> {
    const targetMembership = await this.membershipRepository.findOne({
      where: { id: membershipId, organizationId },
      relations: ['user'],
    });

    if (!targetMembership) {
      throw new NotFoundException('Member not found in this organization');
    }

    if (targetMembership.role === OrganizationRole.OWNER) {
      throw new ForbiddenException('Cannot change the role of the organization owner');
    }

    if (newRole === OrganizationRole.OWNER) {
      throw new BadRequestException(
        'Cannot promote to owner. Use the transfer ownership endpoint.',
      );
    }

    if (targetMembership.userId === actorMembership.userId) {
      throw new BadRequestException('Cannot change your own role');
    }

    targetMembership.role = newRole;
    const updatedMembership = await this.membershipRepository.save(targetMembership);

    this.logger.debug(
      `Member role updated: ${targetMembership.userId} to ${newRole} in org: ${organizationId}`,
    );

    return updatedMembership;
  }

  async removeById(
    organizationId: string,
    membershipId: string,
    actorMembership: Membership,
  ): Promise<void> {
    const targetMembership = await this.membershipRepository.findOne({
      where: { id: membershipId, organizationId },
    });

    if (!targetMembership) {
      throw new NotFoundException('Member not found in this organization');
    }

    if (targetMembership.role === OrganizationRole.OWNER) {
      throw new ForbiddenException('Cannot remove the organization owner');
    }

    if (targetMembership.userId === actorMembership.userId) {
      throw new BadRequestException('Cannot remove yourself. Use the leave endpoint.');
    }

    await this.membershipRepository.softDelete(targetMembership.id);

    this.logger.debug(`Member removed: ${targetMembership.userId} from org: ${organizationId}`);
  }

  async leave(membership: Membership): Promise<void> {
    if (membership.role === OrganizationRole.OWNER) {
      throw new ForbiddenException(
        'Owner cannot leave the organization. Transfer ownership first.',
      );
    }

    await this.membershipRepository.softDelete(membership.id);

    this.logger.debug(`Member left: ${membership.userId} from org: ${membership.organizationId}`);
  }

  async transferOwnership(
    organizationId: string,
    fromUserId: string,
    toUserId: string,
  ): Promise<void> {
    const currentOwner = await this.membershipRepository.findOne({
      where: { organizationId, userId: fromUserId },
    });

    if (!currentOwner || currentOwner.role !== OrganizationRole.OWNER) {
      throw new ForbiddenException('Only the owner can transfer ownership');
    }

    const newOwner = await this.membershipRepository.findOne({
      where: { organizationId, userId: toUserId },
    });

    if (!newOwner) {
      throw new NotFoundException('Target user is not a member of this organization');
    }

    if (fromUserId === toUserId) {
      throw new BadRequestException('Cannot transfer ownership to yourself');
    }

    const queryRunner = this.membershipRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.update(
        Membership,
        { organizationId, userId: fromUserId },
        { role: OrganizationRole.ADMIN },
      );

      await queryRunner.manager.update(
        Membership,
        { organizationId, userId: toUserId },
        { role: OrganizationRole.OWNER },
      );

      await queryRunner.commitTransaction();

      this.logger.debug(
        `Ownership transferred: ${fromUserId} -> ${toUserId} in org: ${organizationId}`,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findByOrganizationAndEmail(
    organizationId: string,
    email: string,
  ): Promise<Membership | null> {
    return this.membershipRepository
      .createQueryBuilder('membership')
      .innerJoin('membership.user', 'user')
      .where('membership.organizationId = :organizationId', { organizationId })
      .andWhere('LOWER(user.email) = LOWER(:email)', { email })
      .getOne();
  }

  async existsForUserInOrg(userId: string, organizationId: string): Promise<boolean> {
    const count = await this.membershipRepository.count({
      where: { userId, organizationId },
    });
    return count > 0;
  }

  async create(
    organizationId: string,
    userId: string,
    role: OrganizationRole,
  ): Promise<Membership> {
    const membership = this.membershipRepository.create({
      organizationId,
      userId,
      role,
    });

    const savedMembership = await this.membershipRepository.save(membership);

    this.logger.debug(`Membership created: ${userId} as ${role} in org: ${organizationId}`);

    return savedMembership;
  }

  async findByUserPaginated(
    userId: string,
    query: OrganizationQueryDto,
  ): Promise<Pagination<Membership>> {
    const {
      page = 1,
      limit = 20,
      sort = OrganizationSortField.NAME,
      order = SortOrder.ASC,
    } = query;

    const queryBuilder = this.membershipRepository
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.organization', 'organization')
      .leftJoinAndSelect('organization.logo', 'logo')
      .where('membership.userId = :userId', { userId });

    const sortField = this.getOrganizationSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    return paginate<Membership>(queryBuilder, { page, limit });
  }

  private getOrganizationSortField(sort: OrganizationSortField): string {
    switch (sort) {
      case OrganizationSortField.CREATED_AT:
        return 'organization.createdAt';
      case OrganizationSortField.NAME:
      default:
        return 'organization.name';
    }
  }

  async findByOrganizationPaginated(
    organizationId: string,
    query: MembershipQueryDto,
  ): Promise<Pagination<Membership>> {
    const {
      page = 1,
      limit = 20,
      sort = MembershipSortField.ROLE,
      order = SortOrder.ASC,
      search,
    } = query;

    const queryBuilder = this.membershipRepository
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.user', 'user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .where('membership.organizationId = :organizationId', { organizationId });

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(user.username) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: searchTerm },
      );
    }

    const sortField = this.getMembershipSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    return paginate<Membership>(queryBuilder, { page, limit });
  }

  private getMembershipSortField(sort: MembershipSortField): string {
    switch (sort) {
      case MembershipSortField.CREATED_AT:
        return 'membership.createdAt';
      case MembershipSortField.NAME:
        return 'user.name';
      case MembershipSortField.ROLE:
      default:
        return 'membership.role';
    }
  }
}
