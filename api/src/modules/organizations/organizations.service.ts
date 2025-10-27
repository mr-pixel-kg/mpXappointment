import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Organization } from './entities/organization.entity';
import { OrganizationSubscription } from './entities/organization-subscription.entity';
import { Repository, DataSource } from 'typeorm';
import { MembershipStatus } from '@/modules/memberships/enums/membership-status.enum';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { CreateOrganizationDto } from '@/modules/organizations/dto/create-organization.dto';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { Media } from '@/modules/media/entities/media.entity';
import { MediaService } from '@/modules/media/media.service';
import { AppointmentPluginSync } from '@/modules/appointments/entities/appointment-plugin-sync.entity';
import sharp from 'sharp';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectPinoLogger(OrganizationsService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(OrganizationSubscription)
    private organizationSubscriptionRepository: Repository<OrganizationSubscription>,
    private dataSource: DataSource,
    private readonly mediaService: MediaService,
    @InjectRepository(AppointmentPluginSync)
    private readonly appointmentPluginSyncRepository: Repository<AppointmentPluginSync>,
  ) {}

  async create(
    options: CreateOrganizationDto,
    ownerId: string,
  ): Promise<Organization> {
    const existing = await this.organizationRepository.findOneBy({
      name: options.name,
    });
    if (existing) {
      throw new ConflictException(
        `Organization name '${options.name}' is taken`,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const organization = manager.create(Organization, {
        ...options,
        isActive: true,
      });
      const saved = await manager.save(organization);

      const subscription = manager.create(OrganizationSubscription, {
        organization: saved,
        isActive: true,
        maxCalendars: 1,
      });
      await manager.save(subscription);

      await manager.save(
        manager.create(Membership, {
          user: { id: ownerId },
          organization: saved,
          role: MembershipRole.OWNER,
          status: MembershipStatus.ACTIVE,
          acceptedAt: new Date(),
        }),
      );

      this.logger.info(
        `Organization ${saved.id} created by user ${ownerId} with default subscription (maxCalendars: 1)`,
      );
      return saved;
    });
  }
  async findAllForUser(
    userId: string,
    query: PaginateQuery,
  ): Promise<Paginated<Organization>> {
    const qb = this.organizationRepository
      .createQueryBuilder('organization')
      .innerJoin('organization.memberships', 'membership')
      .leftJoinAndSelect('organization.profilePicture', 'profilePicture')
      .where('membership.user_id = :userId', { userId })
      .andWhere('membership.status = :status', {
        status: MembershipStatus.ACTIVE,
      })
      .andWhere('organization.is_active = true');

    return paginate(query, qb, {
      sortableColumns: ['name', 'createdAt', 'id'],
      defaultSortBy: [['name', 'ASC']],
      searchableColumns: ['name'],
    });
  }

  async findById(id: string): Promise<Organization> {
    const org = await this.organizationRepository.findOne({
      where: {
        id,
        isActive: true,
      },
      relations: {
        profilePicture: true,
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  async getSubscription(
    organizationId: string,
  ): Promise<OrganizationSubscription> {
    const subscription = await this.organizationSubscriptionRepository.findOne({
      where: { organization: { id: organizationId } },
      relations: ['organization'],
    });

    if (!subscription) {
      throw new NotFoundException('Organization subscription not found');
    }

    return subscription;
  }

  async updateSubscription(
    organizationId: string,
    updates: Partial<OrganizationSubscription>,
  ): Promise<OrganizationSubscription> {
    const subscription = await this.getSubscription(organizationId);

    Object.assign(subscription, updates);

    const updated =
      await this.organizationSubscriptionRepository.save(subscription);

    this.logger.info(`Subscription updated for organization ${organizationId}`);
    return updated;
  }
  async updateOrganization(
    id: string,
    updates: Partial<Organization>,
    userId: string,
  ): Promise<Organization> {
    if (updates.name) {
      const conflict = await this.organizationRepository.findOneBy({
        name: updates.name,
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictException(
          `Organization name '${updates.name}' is taken`,
        );
      }
    }

    const updated = await this.organizationRepository.save({
      id,
      ...updates,
      updatedAt: new Date(),
    });

    this.logger.info(`Organization ${id} updated by user ${userId}`);
    return updated;
  }

  async deleteOrganization(id: string, userId: string): Promise<void> {
    const org = await this.organizationRepository.findOne({
      where: { id },
      relations: ['memberships'],
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const organizationFolderPath = `organizations/${id}/`;

    try {
      const deletedCount = await this.mediaService.deleteByPathPrefix(
        organizationFolderPath,
      );
      this.logger.info(
        `Deleted organization folder and ${deletedCount} media records for organization ${id}`,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to delete organization media folder for ${id}: ${error.message}`,
      );
    }

    try {
      const deleteResult = await this.appointmentPluginSyncRepository.delete({
        organizationId: id,
      });
      this.logger.info(
        `Deleted ${deleteResult.affected || 0} appointment plugin syncs for organization ${id}`,
      );
    } catch (err) {
      this.logger.warn(
        `Failed to delete appointment plugin syncs: ${err.message}`,
      );
    }

    await this.organizationRepository.remove(org);
    this.logger.info(
      `Organization ${id} permanently deleted by user ${userId}`,
    );
  }

  async updateOrganizationPfp(
    organizationId: string,
    userId: string,
    file: Express.Multer.File,
  ): Promise<Media> {
    const org = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!org) throw new NotFoundException('Organization not found');

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    if (org.profilePicture?.id) {
      try {
        await this.mediaService.delete(org.profilePicture.id);
        this.logger.info(
          `Deleted old profile picture: ${org.profilePicture.id}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to delete old profile picture: ${error.message}`,
        );
      }
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(512, 512, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const processedFile: Express.Multer.File = {
      ...file,
      buffer: processedBuffer,
      mimetype: 'image/jpeg',
      originalname: file.originalname.replace(/\.[^.]+$/, '.jpeg'),
    };

    const filePath = `organizations/${organizationId}/pfp.jpeg`;

    const media = await this.mediaService.upload(
      processedFile,
      filePath,
      userId,
    );

    org.profilePicture = media;
    await this.organizationRepository.save(org);

    this.logger.info(
      `Updated profile picture for organization ${organizationId}: ${media.id}`,
    );

    return media;
  }
}
