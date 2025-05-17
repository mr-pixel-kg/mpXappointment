import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { User } from '../users/entities/user.entity';
import { UserOrganization } from '@/module/members/entities/user-organization.entity';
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
      createdBy: userId,
    });
    await this.orgRepo.save(organization);
    await this.userOrgRepo.save({
      user: { id: userId } as User,
      organization,
      role: 'admin',
      isActive: true,
      joinedAt: new Date(),
    });
    return organization;
  }

  async getUserOrganizations(userId: string) {
    const memberships = await this.userOrgRepo.find({
      where: { user: { id: userId }, isActive: true },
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

  async findById(id: string): Promise<Organization | null> {
    return await this.orgRepo.findOne({
      where: { id },
    });
  }

  async checkUserMembership(
    organizationId: string,
    userId: string,
  ): Promise<boolean> {
    const member = await this.userOrgRepo.findOne({
      where: { organization: { id: organizationId }, user: { id: userId } },
    });
    return !!member;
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
}
