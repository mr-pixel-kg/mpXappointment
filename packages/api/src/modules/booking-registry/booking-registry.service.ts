import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { In, IsNull, LessThan, Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { BookingRegistryConfig } from '../../config/booking-registry.config';
import { Organization } from '../organizations/entities/organization.entity';
import {
  BookingInstanceHealth,
  BookingInstanceStatus,
  type BookingInstanceHealthCheck,
} from './constants/booking-registry.constants';
import {
  BookingInstanceQueryDto,
  BookingInstanceSortField,
} from './dto/booking-instance-query.dto';
import { RegisterBookingInstanceDto } from './dto/register-booking-instance.dto';
import { BookingInstance } from './entities/booking-instance.entity';

@Injectable()
export class BookingRegistryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingRegistryService.name);
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    @InjectRepository(BookingInstance)
    private readonly bookingInstanceRepository: Repository<BookingInstance>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const config = this.configService.get<BookingRegistryConfig>('bookingRegistry');

    if (!config?.API_BOOKING_REGISTRY_ENABLED) {
      this.logger.debug('Booking registry is disabled');
      return;
    }

    const intervalMs = config.API_BOOKING_REGISTRY_CLEANUP_INTERVAL_SECONDS * 1000;
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleInstances().catch((error) => {
        this.logger.error('Failed to cleanup stale instances', error);
      });
    }, intervalMs);

    this.logger.log(
      `Booking registry enabled (cleanup every ${config.API_BOOKING_REGISTRY_CLEANUP_INTERVAL_SECONDS}s)`,
    );
  }

  onModuleDestroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  async register(dto: RegisterBookingInstanceDto): Promise<BookingInstance> {
    const now = new Date();
    const organization = await this.resolveOrganization(dto.organizationSlug);

    const existing = await this.bookingInstanceRepository.findOne({
      where: { instanceId: dto.instanceId },
      withDeleted: true,
    });

    if (existing) {
      existing.organization = organization;
      existing.deploymentId = dto.deploymentId ?? null;
      existing.instanceVersion = dto.instanceVersion;
      existing.bookingModuleVersion = dto.bookingModuleVersion;
      existing.baseUrl = dto.baseUrl;
      existing.metadata = dto.metadata ?? existing.metadata;
      existing.status = BookingInstanceStatus.HEALTHY;
      existing.healthChecks = null;
      existing.lastHeartbeat = now;
      existing.registeredAt = now;
      existing.deletedAt = null;

      const saved = await this.bookingInstanceRepository.save(existing);
      this.logger.log(`Re-registered booking instance ${dto.instanceId}`);
      return saved;
    }

    const instance = this.bookingInstanceRepository.create({
      instanceId: dto.instanceId,
      deploymentId: dto.deploymentId ?? null,
      organization,
      instanceVersion: dto.instanceVersion,
      bookingModuleVersion: dto.bookingModuleVersion,
      baseUrl: dto.baseUrl,
      metadata: dto.metadata,
      status: BookingInstanceStatus.HEALTHY,
      lastHeartbeat: now,
      registeredAt: now,
    });

    const saved = await this.bookingInstanceRepository.save(instance);
    this.logger.log(`Registered new booking instance ${dto.instanceId}`);
    return saved;
  }

  async heartbeat(
    instanceId: string,
    health: BookingInstanceHealth = BookingInstanceHealth.OK,
    checks?: Record<string, BookingInstanceHealthCheck>,
  ): Promise<void> {
    const degraded = health === BookingInstanceHealth.DEGRADED;

    const result = await this.bookingInstanceRepository.update(
      {
        instanceId,
        status: In([
          BookingInstanceStatus.HEALTHY,
          BookingInstanceStatus.UNHEALTHY,
          BookingInstanceStatus.DEAD,
        ]),
      },
      {
        lastHeartbeat: new Date(),
        status: degraded ? BookingInstanceStatus.UNHEALTHY : BookingInstanceStatus.HEALTHY,
        healthChecks: checks ?? null,
      },
    );

    if (result.affected === 0) {
      throw new NotFoundException(`Booking instance ${instanceId} not found`);
    }

    if (degraded) {
      const failing = Object.entries(checks ?? {})
        .filter(([, check]) => check.status !== 'ok')
        .map(([name, check]) => (check.message ? `${name} (${check.message})` : name));
      this.logger.warn(
        `Booking instance ${instanceId} reports failing health checks: ${failing.join(', ') || 'unknown'}`,
      );
    }
  }

  async deregister(instanceId: string, deploymentId?: string): Promise<void> {
    const where: Record<string, unknown> = { instanceId };
    if (deploymentId) {
      where.deploymentId = deploymentId;
    }

    const result = await this.bookingInstanceRepository.update(where, {
      status: BookingInstanceStatus.DEREGISTERED,
    });

    if (result.affected === 0) {
      if (deploymentId) {
        this.logger.log(
          `Skipped deregistration for ${instanceId} — deploymentId ${deploymentId} no longer matches (superseded by newer deployment)`,
        );
        return;
      }
      throw new NotFoundException(`Booking instance ${instanceId} not found`);
    }

    this.logger.log(`Deregistered booking instance ${instanceId}`);
  }

  async findAll(query: BookingInstanceQueryDto): Promise<Pagination<BookingInstance>> {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      organizationSlug,
      sortBy = BookingInstanceSortField.REGISTERED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.bookingInstanceRepository
      .createQueryBuilder('instance')
      .leftJoinAndSelect('instance.organization', 'organization');

    if (status) {
      queryBuilder.andWhere('instance.status = :status', { status });
    }

    if (organizationSlug) {
      queryBuilder.andWhere('organization.slug = :organizationSlug', {
        organizationSlug,
      });
    }

    if (search?.trim()) {
      queryBuilder.andWhere('(organization.slug ILIKE :search OR instance.baseUrl ILIKE :search)', {
        search: `%${search.trim()}%`,
      });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case BookingInstanceSortField.LAST_HEARTBEAT:
        queryBuilder.orderBy('instance.lastHeartbeat', sortOrderValue);
        break;
      case BookingInstanceSortField.ORGANIZATION_NAME:
        queryBuilder.orderBy('organization.name', sortOrderValue);
        break;
      case BookingInstanceSortField.REGISTERED_AT:
      default:
        queryBuilder.orderBy('instance.registeredAt', sortOrderValue);
        break;
    }

    return paginate<BookingInstance>(queryBuilder, { page, limit });
  }

  async findByInstanceId(instanceId: string): Promise<BookingInstance | null> {
    return this.bookingInstanceRepository.findOne({
      where: { instanceId },
      relations: ['organization'],
    });
  }

  async findById(id: string): Promise<BookingInstance> {
    const instance = await this.bookingInstanceRepository.findOne({
      where: { id },
      relations: ['organization'],
    });

    if (!instance) {
      throw new NotFoundException(`Booking instance with id ${id} not found`);
    }

    return instance;
  }

  async getStats(): Promise<{ healthy: number; unhealthy: number; dead: number; total: number }> {
    const results = await this.bookingInstanceRepository
      .createQueryBuilder('instance')
      .select('instance.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('instance.status')
      .getRawMany<{ status: BookingInstanceStatus; count: string }>();

    const stats = { healthy: 0, unhealthy: 0, dead: 0, total: 0 };

    for (const row of results) {
      const count = parseInt(row.count, 10);
      stats.total += count;

      if (row.status === BookingInstanceStatus.HEALTHY) stats.healthy = count;
      else if (row.status === BookingInstanceStatus.UNHEALTHY) stats.unhealthy = count;
      else if (row.status === BookingInstanceStatus.DEAD) stats.dead = count;
    }

    return stats;
  }

  async decommission(id: string): Promise<void> {
    const instance = await this.findById(id);
    await this.bookingInstanceRepository.softRemove(instance);
    this.logger.log(`Decommissioned booking instance ${instance.instanceId}`);
  }

  private async resolveOrganization(slug?: string): Promise<Organization | null> {
    if (!slug) return null;

    const organization = await this.organizationRepository.findOne({
      where: { slug },
    });

    if (!organization) {
      throw new BadRequestException(
        `Organization with slug "${slug}" not found. Check the organizationSlug configuration of your booking instance.`,
      );
    }

    return organization;
  }

  async findByOrganization(organizationId: string): Promise<BookingInstance[]> {
    return this.bookingInstanceRepository.find({
      where: [
        {
          organization: { id: organizationId },
          status: In([BookingInstanceStatus.HEALTHY, BookingInstanceStatus.UNHEALTHY]),
        },
        {
          organization: IsNull(),
          status: In([BookingInstanceStatus.HEALTHY, BookingInstanceStatus.UNHEALTHY]),
        },
      ],
      relations: ['organization'],
      order: { registeredAt: 'DESC' },
    });
  }

  async cleanupStaleInstances(): Promise<void> {
    const config = this.configService.get<BookingRegistryConfig>('bookingRegistry');
    if (!config) return;

    const now = new Date();
    const unhealthyThreshold = new Date(
      now.getTime() - config.API_BOOKING_REGISTRY_UNHEALTHY_THRESHOLD_SECONDS * 1000,
    );
    const deadThreshold = new Date(
      now.getTime() - config.API_BOOKING_REGISTRY_DEAD_THRESHOLD_SECONDS * 1000,
    );

    const deadResult = await this.bookingInstanceRepository.update(
      {
        status: In([BookingInstanceStatus.HEALTHY, BookingInstanceStatus.UNHEALTHY]),
        lastHeartbeat: LessThan(deadThreshold),
      },
      { status: BookingInstanceStatus.DEAD },
    );

    const unhealthyResult = await this.bookingInstanceRepository.update(
      {
        status: BookingInstanceStatus.HEALTHY,
        lastHeartbeat: LessThan(unhealthyThreshold),
      },
      { status: BookingInstanceStatus.UNHEALTHY },
    );

    if (deadResult.affected || unhealthyResult.affected) {
      this.logger.log(
        `Stale cleanup: ${unhealthyResult.affected} marked unhealthy, ${deadResult.affected} marked dead`,
      );
    }
  }
}
