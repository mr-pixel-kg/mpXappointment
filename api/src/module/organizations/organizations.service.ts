import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { User } from '../users/entities/user.entity';
import { UserOrganization } from './entities/user-organization.entity';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly userOrgRepo: Repository<UserOrganization>,
  ) {}

  async createOrganization(
    dto: CreateOrganizationDto,
    userId: string,
  ): Promise<Organization> {
    const organization = this.orgRepo.create({
      ...dto,
      created_by: userId,
    });
    await this.orgRepo.save(organization);
    await this.userOrgRepo.save({
      user: { id: userId } as User,
      organization,
      role: 'admin',
      is_active: true,
      joined_at: new Date(),
    });
    return organization;
  }

  async getUserOrganizations(userId: string) {
    const memberships = await this.userOrgRepo.find({
      where: { user: { id: userId }, is_active: true },
      relations: ['organization'],
    });
    return memberships.map((m) => m.organization);
  }
  async findAllOrganizations(
    query: PaginateQuery,
  ): Promise<Paginated<Organization>> {
    return paginate<Organization>(query, this.orgRepo, {
      nullSort: 'last',
      defaultSortBy: [['createdAt', 'DESC']],
      sortableColumns: ['createdAt', 'updatedAt', 'id', 'name'],
      searchableColumns: ['name'],
    });
  }

  async getOrganizationById(id: string, userId: string): Promise<Organization> {
    const organization = await this.orgRepo.findOne({
      where: { id },
      relations: ['members'],
    });

    if (!organization) {
      throw new NotFoundException(`Organization not found`);
    }

    if (!organization.isMember(userId)) {
      throw new ForbiddenException('User is not part of this organization');
    }

    return organization;
  }

  async updateOrganization(
    id: string,
    dto: UpdateOrganizationDto,
    userId: string,
  ): Promise<Organization> {
    await this.orgRepo.update(id, dto);
    return await this.getOrganizationById(id, userId);
  }

  async deleteOrganization(id: string, userId: string): Promise<void> {
    const organization = await this.orgRepo.findOne({
      where: { id },
      relations: ['members'],
    });
    if (!organization) {
      throw new NotFoundException(`Organization not found`);
    }
    if (!organization.isMember(userId)) {
      throw new ForbiddenException('You are not part of this organization');
    }
    if (!organization.isOwner(userId)) {
      throw new ForbiddenException('You are not allowed to do this');
    }
    await this.orgRepo.remove(organization);
  }

  async createInvitation(
    orgId: string,
    inviteeUserId: string,
    inviterUserId: string,
  ): Promise<UserOrganization> {
    const membership = await this.userOrgRepo.findOne({
      where: {
        user: { id: inviterUserId },
        organization: { id: orgId },
        is_active: true,
      },
    });

    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Only admins can invite members');
    }

    const existing = await this.userOrgRepo.findOne({
      where: { user: { id: inviteeUserId }, organization: { id: orgId } },
    });

    if (existing) {
      if (existing.is_active)
        throw new ForbiddenException('User is already a member');
      else throw new ConflictException('User is already invited');
    }

    const invitation = this.userOrgRepo.create({
      user: { id: inviteeUserId } as User,
      organization: { id: orgId } as Organization,
      role: 'member',
      is_active: false,
      joined_at: null,
    });

    return await this.userOrgRepo.save(invitation);
  }

  async acceptInvitation(
    orgId: string,
    userId: string,
  ): Promise<UserOrganization> {
    const invitation = await this.userOrgRepo.findOne({
      where: {
        user: { id: userId },
        organization: { id: orgId },
        is_active: false,
      },
    });

    if (!invitation) {
      throw new NotFoundException('No pending invitation found');
    }

    invitation.is_active = true;
    invitation.joined_at = new Date();
    return await this.userOrgRepo.save(invitation);
  }

  async updateMemberRole(
    orgId: string,
    userId: string,
    role: 'member' | 'admin',
    adminId: string,
  ): Promise<UserOrganization> {
    const membership = await this.userOrgRepo.findOne({
      where: {
        user: { id: adminId },
        organization: { id: orgId },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not part of this organization');
    }

    const member = await this.userOrgRepo.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.role = role;
    return await this.userOrgRepo.save(member);
  }

  async removeMemberFromOrganization(
    orgId: string,
    userId: string,
    adminId: string,
  ): Promise<void> {
    const membership = await this.userOrgRepo.findOne({
      where: {
        user: { id: adminId },
        organization: { id: orgId },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can remove members');
    }

    const member = await this.userOrgRepo.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    await this.userOrgRepo.remove(member);
  }
}
