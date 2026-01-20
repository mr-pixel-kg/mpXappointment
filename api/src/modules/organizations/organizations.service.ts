import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';

import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { StorageConfig } from '../../config/storage.config';
import { LOGO_VALIDATION, StoragePaths } from '../../storage/constants/storage.constants';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { OrganizationInvitation } from '../invitations/entities/organization-invitation.entity';
import type { Media } from '../media/entities/media.entity';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import {
  AdminOrganizationQueryDto,
  AdminOrganizationSortField,
} from './dto/admin-organization-query.dto';
import { AdminOrganizationResponseDto } from './dto/admin-organization-response.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';

@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);
  private readonly storageBucket: string;

  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly auditService: AuditService,
    private readonly imageService: ImageService,
    private readonly configService: ConfigService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

  async create(userId: string, dto: CreateOrganizationDto): Promise<Organization> {
    const slug = await this.generateUniqueSlug(dto.name);

    const queryRunner = this.organizationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let savedOrganization: Organization;

    try {
      const organization = queryRunner.manager.create(Organization, {
        name: dto.name,
        slug,
      });
      savedOrganization = await queryRunner.manager.save(organization);

      const membership = queryRunner.manager.create(Membership, {
        organizationId: savedOrganization.id,
        userId,
        role: OrganizationRole.OWNER,
      });
      await queryRunner.manager.save(membership);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(`Organization created: ${savedOrganization.id} by user: ${userId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.ORGANIZATION.CREATED,
      resourceType: 'organization',
      resourceId: savedOrganization.id,
      resourceName: savedOrganization.name,
      status: AuditStatus.SUCCESS,
      metadata: { slug: savedOrganization.slug },
    });

    return savedOrganization;
  }

  async findById(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  async findUserOrganizationsPaginated(
    userId: string,
    query: OrganizationQueryDto,
  ): Promise<Pagination<Organization & { role: OrganizationRole }>> {
    const paginatedMemberships = await this.membershipsService.findByUserPaginated(userId, query);

    const items = paginatedMemberships.items.map((membership) => {
      const org = membership.organization;
      return Object.assign(org, { role: membership.role });
    });

    return {
      items,
      meta: paginatedMemberships.meta,
      links: paginatedMemberships.links,
    };
  }

  async findAllPaginated(
    query: AdminOrganizationQueryDto,
  ): Promise<Pagination<AdminOrganizationResponseDto>> {
    const {
      page = 1,
      limit = 20,
      search,
      hasQuota,
      quotaActive,
      createdFrom,
      createdTo,
      sortBy = AdminOrganizationSortField.CREATED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.organizationRepository
      .createQueryBuilder('organization')
      .leftJoinAndSelect('organization.logo', 'logo')
      .leftJoin('organization.quota', 'quota')
      .addSelect(['quota.id', 'quota.maxUsers', 'quota.maxCalendars', 'quota.isActive'])
      .leftJoin('quota.plugins', 'quotaPlugins')
      .loadRelationCountAndMap('organization.memberCount', 'organization.memberships')
      .loadRelationCountAndMap(
        'organization.calendarCount',
        'organization.memberships',
        'calendarMembership',
        (qb) =>
          qb
            .innerJoin('calendars', 'calendar', 'calendar.organizationId = organization.id')
            .andWhere('calendar.deletedAt IS NULL'),
      );

    queryBuilder
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT calendar.id)', 'count')
          .from('calendars', 'calendar')
          .where('calendar.organizationId = organization.id')
          .andWhere('calendar.deletedAt IS NULL');
      }, 'calendarCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT form.id)', 'count')
          .from('forms', 'form')
          .where('form.organizationId = organization.id')
          .andWhere('form.deletedAt IS NULL');
      }, 'formCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT appointment.id)', 'count')
          .from('appointments', 'appointment')
          .innerJoin('calendars', 'cal', 'cal.id = appointment.calendarId')
          .where('cal.organizationId = organization.id')
          .andWhere('appointment.deletedAt IS NULL');
      }, 'appointmentCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT membership.id)', 'count')
          .from('memberships', 'membership')
          .where('membership.organizationId = organization.id')
          .andWhere('membership.deletedAt IS NULL');
      }, 'memberCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT qp.id)', 'count')
          .from('organization_quota_plugins', 'qp')
          .where('qp.quotaId = quota.id');
      }, 'pluginCount');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(organization.name) LIKE :search OR LOWER(organization.slug) LIKE :search)',
        { search: searchTerm },
      );
    }

    if (hasQuota !== undefined) {
      if (hasQuota) {
        queryBuilder.andWhere('quota.id IS NOT NULL');
      } else {
        queryBuilder.andWhere('quota.id IS NULL');
      }
    }

    if (quotaActive !== undefined) {
      queryBuilder.andWhere('quota.isActive = :quotaActive', { quotaActive });
    }

    if (createdFrom) {
      queryBuilder.andWhere('organization.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
    }

    if (createdTo) {
      queryBuilder.andWhere('organization.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case AdminOrganizationSortField.NAME:
        queryBuilder.orderBy('organization.name', sortOrderValue);
        break;
      case AdminOrganizationSortField.MEMBER_COUNT:
        queryBuilder.orderBy('memberCount', sortOrderValue);
        break;
      case AdminOrganizationSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('organization.createdAt', sortOrderValue);
        break;
    }

    const result = await paginate<Organization>(queryBuilder, { page, limit });

    const items = result.items.map((org: Organization & Record<string, unknown>) => {
      const rawOrg = org as unknown as Record<string, unknown>;
      const quota = (
        org as unknown as {
          quota?: { id: string; maxUsers: number; maxCalendars: number; isActive: boolean };
        }
      ).quota;

      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo,
        memberCount: Number(rawOrg.memberCount) || 0,
        calendarCount: Number(rawOrg.calendarCount) || 0,
        formCount: Number(rawOrg.formCount) || 0,
        appointmentCount: Number(rawOrg.appointmentCount) || 0,
        quota: quota
          ? {
              id: quota.id,
              maxUsers: quota.maxUsers,
              maxCalendars: quota.maxCalendars,
              isActive: quota.isActive,
              pluginCount: Number(rawOrg.pluginCount) || 0,
            }
          : null,
        createdAt: org.createdAt,
        updatedAt: org.updatedAt,
      } as AdminOrganizationResponseDto;
    });

    return {
      items,
      meta: result.meta,
      links: result.links,
    };
  }

  async update(organizationId: string, dto: UpdateOrganizationDto): Promise<Organization> {
    const organization = await this.findById(organizationId);

    if (dto.slug && dto.slug !== organization.slug) {
      const existingOrg = await this.organizationRepository.findOne({
        where: { slug: dto.slug },
      });

      if (existingOrg) {
        throw new ConflictException('An organization with this slug already exists');
      }
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};
    if (dto.name && dto.name !== organization.name) {
      changes.name = { old: organization.name, new: dto.name };
    }
    if (dto.slug && dto.slug !== organization.slug) {
      changes.slug = { old: organization.slug, new: dto.slug };
    }

    await this.organizationRepository.update(organizationId, dto);
    this.logger.debug(`Organization updated: ${organizationId}`);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorType: ActorType.USER,
        eventType: EventTypes.ORGANIZATION.UPDATED,
        resourceType: 'organization',
        resourceId: organizationId,
        resourceName: organization.name,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    return this.findById(organizationId);
  }

  async delete(organizationId: string): Promise<void> {
    const organization = await this.findById(organizationId);
    const queryRunner = this.organizationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.softDelete(Membership, { organizationId });
      await queryRunner.manager.softDelete(OrganizationInvitation, { organizationId });
      await queryRunner.manager.softDelete(Organization, organizationId);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(
      `Organization soft deleted with cascaded memberships and invitations: ${organizationId}`,
    );

    this.auditService.log({
      actorType: ActorType.USER,
      eventType: EventTypes.ORGANIZATION.DELETED,
      resourceType: 'organization',
      resourceId: organizationId,
      resourceName: organization.name,
      status: AuditStatus.SUCCESS,
    });
  }

  async uploadLogo(organizationId: string, file: Express.Multer.File): Promise<Organization> {
    const organization = await this.findById(organizationId);
    const oldLogo = organization.logo;

    const processedImage = await this.imageService.processSquareImage(file.buffer, LOGO_VALIDATION);
    const filename = StoragePaths.generateTimestampedFilename(processedImage.extension);
    const objectKey = StoragePaths.organizationLogo(organizationId, filename);

    const uploadResult = await this.storageService.uploadFile(
      this.storageBucket,
      objectKey,
      processedImage.buffer,
      {
        contentType: processedImage.mimeType,
        size: processedImage.buffer.length,
      },
    );

    const mediaInput: CreateMediaInput = {
      bucket: this.storageBucket,
      key: objectKey,
      originalName: file.originalname,
      mimeType: processedImage.mimeType,
      size: processedImage.buffer.length,
      etag: uploadResult.etag,
    };

    organization.logo = await this.mediaService.create(mediaInput);
    const updatedOrganization = await this.organizationRepository.save(organization);

    if (oldLogo) {
      await this.deleteLogoMedia(oldLogo);
    }

    this.logger.debug(`Logo updated for organization: ${organizationId}`);
    return updatedOrganization;
  }

  async deleteLogo(organizationId: string): Promise<Organization> {
    const organization = await this.findById(organizationId);

    if (!organization.logo) {
      throw new NotFoundException('Organization does not have a logo');
    }

    const logoToDelete = organization.logo;

    organization.logo = null;
    const updatedOrganization = await this.organizationRepository.save(organization);

    await this.deleteLogoMedia(logoToDelete);

    this.logger.debug(`Logo deleted for organization: ${organizationId}`);
    return updatedOrganization;
  }

  private async deleteLogoMedia(media: Media): Promise<void> {
    await this.storageService.delete(media.bucket, media.key);
    await this.mediaService.hardDelete(media.id);
  }

  private async generateUniqueSlug(name: string): Promise<string> {
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;

    while (await this.organizationRepository.findOne({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    return slug;
  }
}
