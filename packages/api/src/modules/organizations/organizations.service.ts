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
import { Calendar } from '../calendars/entities/calendar.entity';
import { Form } from '../forms/entities/form.entity';
import { StorageConfig } from '../../config/storage.config';
import { LOGO_VALIDATION, StoragePaths } from '../../storage/constants/storage.constants';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { OrganizationInvitation } from '../invitations/entities/organization-invitation.entity';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { User } from '../users/entities/user.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import {
  AdminOrganizationQueryDto,
  AdminOrganizationSortField,
} from './dto/admin-organization-query.dto';
import { AdminOrganizationResponseDto } from './dto/admin-organization-response.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { OrganizationStatsResponseDto } from './dto/organization-stats-response.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { OrganizationQuotaService } from './services/organization-quota.service';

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
    private readonly organizationQuotaService: OrganizationQuotaService,
    private readonly slugRedirectsService: SlugRedirectsService,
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
      await this.slugRedirectsService.claimSlug(
        { segment: SlugRedirectSegment.ORGANIZATION },
        slug,
        queryRunner.manager,
      );

      const membership = queryRunner.manager.create(Membership, {
        organization: { id: savedOrganization.id } as Organization,
        user: { id: userId } as User,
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
      .leftJoinAndSelect('organization.quota', 'quota')
      .leftJoinAndSelect('quota.plugins', 'quotaPlugins');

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
      case AdminOrganizationSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('organization.createdAt', sortOrderValue);
        break;
    }

    const result = await paginate<Organization>(queryBuilder, { page, limit });

    const items: AdminOrganizationResponseDto[] = result.items.map((org) => {
      const quota = org.quota;

      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo,
        quota: quota
          ? {
              id: quota.id,
              maxUsers: quota.maxUsers,
              maxCalendars: quota.maxCalendars,
              isActive: quota.isActive,
              pluginCount: quota.plugins?.length ?? 0,
            }
          : null,
        createdAt: org.createdAt,
        updatedAt: org.updatedAt,
      };
    });

    return {
      items,
      meta: result.meta,
      links: result.links,
    };
  }

  async update(
    organizationId: string,
    dto: UpdateOrganizationDto,
    actorId: string,
  ): Promise<Organization> {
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

    await this.organizationRepository.manager.transaction(async (manager) => {
      await manager.getRepository(Organization).update(organizationId, dto);
      if (changes.slug && dto.slug) {
        await this.slugRedirectsService.recordSlugChange(
          { segment: SlugRedirectSegment.ORGANIZATION, organizationId },
          organization.slug,
          dto.slug,
          manager,
        );
      }
    });
    this.logger.debug(`Organization updated: ${organizationId}`);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId,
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

  async delete(organizationId: string, actorId: string): Promise<void> {
    const organization = await this.findById(organizationId);
    const queryRunner = this.organizationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.delete(Calendar, { organization: { id: organizationId } });

      await queryRunner.manager.delete(Form, { organization: { id: organizationId } });

      await queryRunner.manager.softDelete(Membership, { organization: { id: organizationId } });
      await queryRunner.manager.softDelete(OrganizationInvitation, {
        organization: { id: organizationId },
      });
      await queryRunner.manager.softDelete(Organization, organizationId);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(
      `Organization soft deleted with hard-deleted calendars/forms and soft-deleted memberships/invitations: ${organizationId}`,
    );

    this.auditService.log({
      actorId,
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
      await this.mediaService.softDelete(oldLogo.id);
    }

    this.logger.debug(`Logo updated for organization: ${organizationId}`);

    this.auditService.log({
      actorType: ActorType.USER,
      eventType: EventTypes.ORGANIZATION.LOGO_UPLOADED,
      resourceType: 'organization',
      resourceId: organizationId,
      resourceName: organization.name,
      status: AuditStatus.SUCCESS,
      changes: {
        logoId: { old: oldLogo?.id ?? null, new: organization.logo.id },
        logoUrl: {
          old: oldLogo ? this.mediaService.getUrl(oldLogo) : null,
          new: this.mediaService.getUrl(organization.logo),
        },
      },
    });

    return updatedOrganization;
  }

  async deleteLogo(organizationId: string): Promise<Organization> {
    const organization = await this.findById(organizationId);

    if (!organization.logo) {
      throw new NotFoundException('Organization does not have a logo');
    }

    const oldLogo = organization.logo;
    const oldLogoUrl = this.mediaService.getUrl(oldLogo);

    organization.logo = null;
    const updatedOrganization = await this.organizationRepository.save(organization);

    await this.mediaService.softDelete(oldLogo.id);

    this.logger.debug(`Logo deleted for organization: ${organizationId}`);

    this.auditService.log({
      actorType: ActorType.USER,
      eventType: EventTypes.ORGANIZATION.LOGO_DELETED,
      resourceType: 'organization',
      resourceId: organizationId,
      resourceName: organization.name,
      status: AuditStatus.SUCCESS,
      changes: {
        logoId: { old: oldLogo.id, new: null },
        logoUrl: { old: oldLogoUrl, new: null },
      },
    });

    return updatedOrganization;
  }

  async getOrganizationStats(organizationId: string): Promise<OrganizationStatsResponseDto> {
    await this.findById(organizationId);

    const stats = await this.organizationRepository
      .createQueryBuilder('organization')
      .select([])
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT membership.id)', 'count')
          .from('memberships', 'membership')
          .where('membership.organizationId = organization.id')
          .andWhere('membership.deletedAt IS NULL');
      }, 'memberCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT calendar.id)', 'count')
          .from('calendars', 'calendar')
          .where('calendar.organizationId = organization.id');
      }, 'calendarCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT form.id)', 'count')
          .from('forms', 'form')
          .where('form.organizationId = organization.id');
      }, 'formCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT appointment.id)', 'count')
          .from('appointments', 'appointment')
          .innerJoin('calendars', 'cal', 'cal.id = appointment.calendarId')
          .where('cal.organizationId = organization.id');
      }, 'appointmentCount')
      .where('organization.id = :organizationId', { organizationId })
      .getRawOne<{
        memberCount: string | null;
        calendarCount: string | null;
        formCount: string | null;
        appointmentCount: string | null;
      }>();

    return {
      memberCount: Number(stats?.memberCount) || 0,
      calendarCount: Number(stats?.calendarCount) || 0,
      formCount: Number(stats?.formCount) || 0,
      appointmentCount: Number(stats?.appointmentCount) || 0,
    };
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
