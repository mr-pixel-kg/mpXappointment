import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { User } from '../users/entities/user.entity';
import { Membership } from '@/module/members/entities/membership.entity';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { OrganizationPfp } from '@/module/organizations/entities/organization-pfp.entity';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    @InjectRepository(OrganizationPfp)
    private readonly organizationPfpRepository: Repository<OrganizationPfp>,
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
    await this.membershipRepository.save({
      user,
      organization,
      role: 'admin',
      isActive: true,
      joinedAt: new Date(),
    });
    return organization;
  }

  async getUsersMemberships(user: User) {
    const memberships = await this.membershipRepository.find({
      where: { user: { id: user.id }, isActive: true },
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
    const member = await this.membershipRepository.findOne({
      where: {
        organization: { id: organizationId },
        user: { id: userId },
        isActive: true,
      },
    });
    return !!member;
  }

  async checkUserAdmin(
    organizationId: string,
    userId: string,
  ): Promise<boolean> {
    const admin = await this.membershipRepository.findOne({
      where: {
        organization: { id: organizationId },
        user: { id: userId },
        isActive: true,
        role: 'admin',
      },
      relations: ['organization', 'user'],
    });
    return !!admin;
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

  async updateProfilePicture(
    orgId: string,
    buffer: Buffer,
  ): Promise<Organization | null> {
    const organization = await this.organizationRepository.findOne({
      where: { id: orgId },
      relations: ['pfp'],
    });

    if (!organization) {
      throw new BadRequestException('Organization not found');
    }

    if (organization.pfp) {
      await this.organizationPfpRepository.remove(organization.pfp);
    }

    const newPfp = this.organizationPfpRepository.create({
      data: buffer,
      organization: organization,
    });

    await this.organizationPfpRepository.save(newPfp);

    return this.findById(orgId);
  }

  async getOrgPfpById(pfpId: string): Promise<Buffer | null> {
    try {
      const pfp = await this.organizationPfpRepository.findOne({
        where: { id: pfpId },
        select: ['data'],
      });
      return pfp?.data ?? null;
    } catch {
      return null;
    }
  }
}
