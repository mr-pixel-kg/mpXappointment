import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import {
  CreateOverrideDto,
  GetOverridesQueryDto,
  OverrideResponseDto,
  UpdateOverrideDto,
} from '../dto/availability-override.dto';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { naiveTimestampString } from '../utils/naive-timestamp';

@Injectable()
export class AvailabilityOverrideService {
  private readonly logger = new Logger(AvailabilityOverrideService.name);

  constructor(
    @InjectRepository(AvailabilityOverride)
    private readonly overrideRepository: Repository<AvailabilityOverride>,
    private readonly auditService: AuditService,
  ) {}

  async getOverrides(
    calendarId: string,
    query: GetOverridesQueryDto,
  ): Promise<OverrideResponseDto[]> {
    const qb = this.overrideRepository
      .createQueryBuilder('override')
      .where('override.calendar_id = :calendarId', { calendarId })
      .orderBy('override.start_at', 'ASC');

    if (query.startDate) {
      const startDateTime = `${query.startDate}T00:00:00`;
      qb.andWhere('override.end_at > :startDateTime', { startDateTime });
    }

    if (query.endDate) {
      const endDateTime = `${query.endDate}T23:59:59`;
      qb.andWhere('override.start_at < :endDateTime', { endDateTime });
    }

    const overrides = await qb.getMany();
    return overrides.map(this.toOverrideResponse);
  }

  async createOverride(
    calendarId: string,
    userId: string,
    dto: CreateOverrideDto,
  ): Promise<OverrideResponseDto> {
    this.validateTimeRange(dto.startAt, dto.endAt);

    const override = this.overrideRepository.create({
      calendar: { id: calendarId },
      startAt: dto.startAt,
      endAt: dto.endAt,
      isAvailable: dto.isAvailable,
      title: dto.title ?? null,
    });

    const saved = await this.overrideRepository.save(override);
    this.logger.debug(`Override created: ${saved.id} for calendar: ${calendarId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_CREATED,
      resourceType: 'availability_override',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId,
        isAvailable: dto.isAvailable,
        title: dto.title,
      },
    });

    return this.toOverrideResponse(saved);
  }

  async updateOverride(
    calendarId: string,
    overrideId: string,
    userId: string,
    dto: UpdateOverrideDto,
  ): Promise<OverrideResponseDto> {
    const override = await this.overrideRepository.findOne({
      where: { id: overrideId, calendar: { id: calendarId } },
    });

    if (!override) {
      throw new NotFoundException('Override not found');
    }

    const currentStartAt = naiveTimestampString(override.startAt);
    const currentEndAt = naiveTimestampString(override.endAt);
    const startAt = dto.startAt ?? currentStartAt;
    const endAt = dto.endAt ?? currentEndAt;

    this.validateTimeRange(startAt, endAt);

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.startAt && dto.startAt !== currentStartAt) {
      changes.startAt = { old: currentStartAt, new: dto.startAt };
      override.startAt = dto.startAt;
    }
    if (dto.endAt && dto.endAt !== currentEndAt) {
      changes.endAt = { old: currentEndAt, new: dto.endAt };
      override.endAt = dto.endAt;
    }
    if (dto.isAvailable !== undefined && dto.isAvailable !== override.isAvailable) {
      changes.isAvailable = { old: override.isAvailable, new: dto.isAvailable };
      override.isAvailable = dto.isAvailable;
    }
    if (dto.title !== undefined && dto.title !== override.title) {
      changes.title = { old: override.title, new: dto.title };
      override.title = dto.title ?? null;
    }

    const updated = await this.overrideRepository.save(override);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_UPDATED,
        resourceType: 'availability_override',
        resourceId: overrideId,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { calendarId },
      });
    }

    return this.toOverrideResponse(updated);
  }

  async deleteOverride(calendarId: string, overrideId: string, userId: string): Promise<void> {
    const override = await this.overrideRepository.findOne({
      where: { id: overrideId, calendar: { id: calendarId } },
    });

    if (!override) {
      throw new NotFoundException('Override not found');
    }

    await this.overrideRepository.delete(overrideId);
    this.logger.debug(`Override deleted: ${overrideId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.OVERRIDE_DELETED,
      resourceType: 'availability_override',
      resourceId: overrideId,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, title: override.title },
    });
  }

  async getOverridesInRange(
    calendarId: string,
    rangeStart: string,
    rangeEnd: string,
  ): Promise<AvailabilityOverride[]> {
    return this.overrideRepository.find({
      where: {
        calendar: { id: calendarId },
        startAt: LessThan(rangeEnd),
        endAt: MoreThan(rangeStart),
      },
      order: { startAt: 'ASC' },
    });
  }

  private validateTimeRange(startAt: string, endAt: string): void {
    if (endAt <= startAt) {
      throw new BadRequestException('endAt must be greater than startAt');
    }
  }

  private toOverrideResponse = (override: AvailabilityOverride): OverrideResponseDto => ({
    id: override.id,
    startAt: naiveTimestampString(override.startAt),
    endAt: naiveTimestampString(override.endAt),
    isAvailable: override.isAvailable,
    title: override.title,
    createdAt: override.createdAt,
  });
}
