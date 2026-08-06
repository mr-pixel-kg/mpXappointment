import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import {
  CreateOverrideDto,
  GetOverridesQueryDto,
  OverrideResponseDto,
  UpdateOverrideDto,
} from '../dto/availability-override.dto';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilityOverrideTimeKind } from '../enums/availability-override-time-kind.enum';
import { naiveTimestampString } from '../utils/naive-timestamp';
import { dateOnly, overrideNaiveInterval } from '../utils/override-interval';

interface OverrideShape {
  timeKind: AvailabilityOverrideTimeKind;
  startAt: string | null;
  endAt: string | null;
  startDate: string | null;
  endDate: string | null;
}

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
    const overrides = await this.overrideRepository.find({
      where: { calendar: { id: calendarId } },
    });

    const rangeStart = query.startDate ? `${query.startDate}T00:00:00` : null;
    const rangeEnd = query.endDate ? `${query.endDate}T23:59:59` : null;

    return overrides
      .map((override) => ({ override, interval: overrideNaiveInterval(override) }))
      .filter(
        ({ interval }) =>
          (rangeStart === null || interval.endAt > rangeStart) &&
          (rangeEnd === null || interval.startAt < rangeEnd),
      )
      .sort((a, b) => a.interval.startAt.localeCompare(b.interval.startAt))
      .map(({ override }) => this.toOverrideResponse(override));
  }

  async createOverride(
    calendarId: string,
    userId: string,
    dto: CreateOverrideDto,
  ): Promise<OverrideResponseDto> {
    const shape = this.resolveShape(dto);

    const override = this.overrideRepository.create({
      calendar: { id: calendarId },
      ...shape,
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

    const current = this.currentShape(override);
    const merged = this.resolveShape({
      startAt: dto.startAt ?? (dto.startDate ? undefined : (current.startAt ?? undefined)),
      endAt: dto.endAt ?? (dto.endDate ? undefined : (current.endAt ?? undefined)),
      startDate: dto.startDate ?? (dto.startAt ? undefined : (current.startDate ?? undefined)),
      endDate: dto.endDate ?? (dto.endAt ? undefined : (current.endDate ?? undefined)),
    });

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    for (const key of ['timeKind', 'startAt', 'endAt', 'startDate', 'endDate'] as const) {
      if (merged[key] !== current[key]) {
        changes[key] = { old: current[key], new: merged[key] };
      }
    }
    Object.assign(override, merged);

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
    const overrides = await this.overrideRepository.find({
      where: { calendar: { id: calendarId } },
    });

    return overrides
      .map((override) => ({ override, interval: overrideNaiveInterval(override) }))
      .filter(({ interval }) => interval.startAt < rangeEnd && interval.endAt > rangeStart)
      .sort((a, b) => a.interval.startAt.localeCompare(b.interval.startAt))
      .map(({ override }) => override);
  }

  private resolveShape(input: {
    startAt?: string;
    endAt?: string;
    startDate?: string;
    endDate?: string;
  }): OverrideShape {
    const hasTimed = Boolean(input.startAt || input.endAt);
    const hasAllDay = Boolean(input.startDate || input.endDate);

    if (hasTimed && hasAllDay) {
      throw new BadRequestException(
        'Provide either startAt/endAt for a timed override or startDate/endDate for an all-day override, not both',
      );
    }

    if (hasAllDay) {
      if (!input.startDate || !input.endDate) {
        throw new BadRequestException('All-day overrides require both startDate and endDate');
      }
      if (input.endDate <= input.startDate) {
        throw new BadRequestException('endDate must be greater than startDate');
      }
      return {
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startAt: null,
        endAt: null,
        startDate: input.startDate,
        endDate: input.endDate,
      };
    }

    if (!input.startAt || !input.endAt) {
      throw new BadRequestException('Timed overrides require both startAt and endAt');
    }
    if (input.endAt <= input.startAt) {
      throw new BadRequestException('endAt must be greater than startAt');
    }
    return {
      timeKind: AvailabilityOverrideTimeKind.TIMED,
      startAt: input.startAt,
      endAt: input.endAt,
      startDate: null,
      endDate: null,
    };
  }

  private currentShape(override: AvailabilityOverride): OverrideShape {
    return {
      timeKind: override.timeKind,
      startAt: override.startAt === null ? null : naiveTimestampString(override.startAt),
      endAt: override.endAt === null ? null : naiveTimestampString(override.endAt),
      startDate: override.startDate === null ? null : dateOnly(override.startDate),
      endDate: override.endDate === null ? null : dateOnly(override.endDate),
    };
  }

  private toOverrideResponse = (override: AvailabilityOverride): OverrideResponseDto => {
    const shape = this.currentShape(override);
    return {
      id: override.id,
      timeKind: shape.timeKind,
      startAt: shape.startAt,
      endAt: shape.endAt,
      startDate: shape.startDate,
      endDate: shape.endDate,
      isAvailable: override.isAvailable,
      title: override.title,
      createdAt: override.createdAt,
    };
  };
}
