import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pagination } from 'nestjs-typeorm-paginate';
import sharp from 'sharp';
import { Repository } from 'typeorm';

import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import type { Media } from '../media/entities/media.entity';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationInvitation } from '../invitations/entities/organization-invitation.entity';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';

const ORGANIZATIONS_BUCKET = 'organizations';
const LOGO_OUTPUT_SIZE = 256;

@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly auditService: AuditService,
  ) {}

  async create(userId: string, dto: CreateOrganizationDto): Promise<Organization> {
    const slug = await this.generateUniqueSlug(dto.name);

    const queryRunner = this.organizationRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const organization = queryRunner.manager.create(Organization, {
        name: dto.name,
        slug,
      });
      const savedOrganization = await queryRunner.manager.save(organization);

      const membership = queryRunner.manager.create(Membership, {
        organizationId: savedOrganization.id,
        userId,
        role: OrganizationRole.OWNER,
      });
      await queryRunner.manager.save(membership);

      await queryRunner.commitTransaction();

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
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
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

  async findUserOrganizations(
    userId: string,
  ): Promise<(Organization & { role: OrganizationRole })[]> {
    const memberships = await this.membershipsService.findByUser(userId);

    return memberships.map((membership) => ({
      ...membership.organization,
      role: membership.role,
    }));
  }

  async findUserOrganizationsPaginated(
    userId: string,
    query: OrganizationQueryDto,
  ): Promise<Pagination<Organization & { role: OrganizationRole }>> {
    const paginatedMemberships = await this.membershipsService.findByUserPaginated(userId, query);

    const items = paginatedMemberships.items.map((membership) => ({
      ...membership.organization,
      role: membership.role,
    }));

    return {
      items,
      meta: paginatedMemberships.meta,
      links: paginatedMemberships.links,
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
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async uploadLogo(organizationId: string, file: Express.Multer.File): Promise<Organization> {
    const organization = await this.findById(organizationId);
    const oldLogo = organization.logo;

    const processedImage = await this.processLogo(file.buffer);
    const objectKey = `${organizationId}/logo/${Date.now()}.webp`;

    await this.storageService.ensureBucket(ORGANIZATIONS_BUCKET, true);

    const uploadResult = await this.storageService.uploadFile(
      ORGANIZATIONS_BUCKET,
      objectKey,
      processedImage,
      {
        contentType: 'image/webp',
        size: processedImage.length,
      },
    );

    const mediaInput: CreateMediaInput = {
      bucket: ORGANIZATIONS_BUCKET,
      key: objectKey,
      originalName: file.originalname,
      mimeType: 'image/webp',
      size: processedImage.length,
      etag: uploadResult.etag,
    };

    const newMedia = await this.mediaService.create(mediaInput);

    organization.logo = newMedia;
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

  private async processLogo(buffer: Buffer): Promise<Buffer> {
    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();

      const width = metadata.width || LOGO_OUTPUT_SIZE;
      const height = metadata.height || LOGO_OUTPUT_SIZE;
      const size = Math.min(width, height);

      return await image
        .extract({
          left: Math.floor((width - size) / 2),
          top: Math.floor((height - size) / 2),
          width: size,
          height: size,
        })
        .resize(LOGO_OUTPUT_SIZE, LOGO_OUTPUT_SIZE)
        .webp({ quality: 85 })
        .toBuffer();
    } catch (error) {
      this.logger.error(
        `Failed to process logo image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadRequestException('Invalid or corrupted image file');
    }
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
