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
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { MembershipStatus } from '@/modules/memberships/enums/membership-status.enum';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { CreateOrganizationDto } from '@/modules/organizations/dto/create-organization.dto';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { FileStorageService } from '@/file-storage/file-storage.service';
import { OrganizationProfilePicture } from './entities/organization-pfp.entity';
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
    private memberships: MembershipsService,
    private dataSource: DataSource,
    private readonly fileStorageService: FileStorageService,
    @InjectRepository(OrganizationProfilePicture)
    private readonly organizationProfilePictureRepository: Repository<OrganizationProfilePicture>,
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
      .leftJoinAndSelect('profilePicture.organization', 'pfpOrganization')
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
        profilePicture: {
          organization: true,
        },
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
      relations: ['memberships', 'profilePicture'],
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    if (org.profilePicture?.filePath) {
      try {
        await this.fileStorageService.deleteFile(org.profilePicture.filePath);
        this.logger.info(`Deleted profile picture file for organization ${id}`);
      } catch (err) {
        this.logger.warn(
          `Failed to delete profile picture file: ${err.message}`,
        );
      }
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
  ): Promise<OrganizationProfilePicture> {
    const org = await this.organizationRepository.findOne({
      where: { id: organizationId },
      relations: ['profilePicture', 'profilePicture.organization'],
    });

    if (!org) throw new NotFoundException('Organization not found');

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(512, 512, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const filePath = `organizations/${organizationId}/pfp.jpeg`;

    if (org.profilePicture) {
      try {
        await this.fileStorageService.deleteFile(org.profilePicture.filePath);
      } catch (err) {
        this.logger.warn(`Failed to delete old MinIO file: ${err.message}`);
      }

      await this.organizationProfilePictureRepository.remove(
        org.profilePicture,
      );
    }

    await this.fileStorageService.uploadFile(
      filePath,
      processedBuffer,
      'image/jpeg',
    );

    const newPfp = this.organizationProfilePictureRepository.create({
      filePath,
      fileName: file.originalname,
      mimeType: 'image/jpeg',
      fileSize: processedBuffer.length,
      uploadedBy: { id: userId },
      organization: { id: organizationId },
    });

    await this.organizationProfilePictureRepository.save(newPfp);

    org.profilePicture = newPfp;
    await this.organizationRepository.save(org);

    return newPfp;
  }

  async getOrganizationPfp(
    organizationId: string,
    pfpId: string,
  ): Promise<OrganizationProfilePicture> {
    const pfp = await this.organizationProfilePictureRepository.findOne({
      where: {
        id: pfpId,
        organization: { id: organizationId },
      },
      relations: ['organization'],
    });

    if (!pfp) throw new NotFoundException('Profile picture not found');
    return pfp;
  }

  getProfilePictureStream(filePath: string) {
    return this.fileStorageService.getFile(filePath);
  }
}
