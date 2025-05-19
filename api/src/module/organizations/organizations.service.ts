import { Injectable, NotFoundException } from '@nestjs/common';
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
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepository: Repository<UserOrganization>,
  ) {}

  async createOrganization(
    dto: CreateOrganizationDto,
    user: User,
  ): Promise<Organization> {
    const organization = this.organizationRepository.create({
      ...dto,
      createdBy: user,
    });
    await this.organizationRepository.save(organization);
    await this.userOrganizationRepository.save({
      user,
      organization,
      role: 'admin',
      isActive: true,
      joinedAt: new Date(),
    });
    return organization;
  }

  async getUserOrganizations(user: User) {
    const memberships = await this.userOrganizationRepository.find({
      where: { user, isActive: true },
      relations: ['organization'],
    });
    return memberships.map((m) => m.organization);
  }
  async findAllOrganizations(
    query: PaginateQuery,
  ): Promise<Paginated<Organization>> {
    return paginate<Organization>(query, this.organizationRepository, {
      nullSort: 'last',
      defaultSortBy: [['createdAt', 'DESC']],
      sortableColumns: ['createdAt', 'updatedAt', 'id', 'name'],
      searchableColumns: ['name'],
    });
  }

  async getOrganization(organization: Organization): Promise<Organization> {
    let orgWithRelations: Organization | null = organization;

    if (!orgWithRelations.members) {
      orgWithRelations = await this.organizationRepository.findOne({
        where: { id: organization.id },
        relations: ['members'],
      });

      if (!orgWithRelations) {
        throw new NotFoundException(`Organization not found`);
      }
    }
    return orgWithRelations;
  }

  async findById(id: string): Promise<Organization | null> {
    return await this.organizationRepository.findOne({
      where: { id },
      relations: ['createdBy'],
    });
  }

  async checkUserMembership(
    organizationId: string,
    userId: string,
  ): Promise<boolean> {
    const member = await this.userOrganizationRepository.findOne({
      where: {
        organization: { id: organizationId },
        user: { id: userId },
        isActive: true,
      },
    });
    return !!member;
  }

  async updateOrganization(
    organization: Organization,
    dto: UpdateOrganizationDto,
  ): Promise<Organization> {
    await this.organizationRepository.update(organization.id, dto);
    return await this.getOrganization(organization);
  }

  async deleteOrganization(organization: Organization): Promise<void> {
    if (!organization) {
      throw new NotFoundException(`Organization not found`);
    }
    await this.organizationRepository.remove(organization);
  }
}
