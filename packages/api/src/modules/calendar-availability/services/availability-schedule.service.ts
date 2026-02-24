import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import {
  BulkSetSchedulesDto,
  CreateScheduleDto,
  ScheduleResponseDto,
} from '../dto/availability-schedule.dto';
import { AvailabilitySchedule } from '../entities/availability-schedule.entity';

@Injectable()
export class AvailabilityScheduleService {
  private readonly logger = new Logger(AvailabilityScheduleService.name);

  constructor(
    @InjectRepository(AvailabilitySchedule)
    private readonly scheduleRepository: Repository<AvailabilitySchedule>,
    private readonly auditService: AuditService,
  ) {}

  async getSchedules(calendarId: string): Promise<ScheduleResponseDto[]> {
    const schedules = await this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });

    return schedules.map(this.toScheduleResponse);
  }

  async createSchedule(
    calendarId: string,
    userId: string,
    dto: CreateScheduleDto,
  ): Promise<ScheduleResponseDto> {
    this.validateTimeRange(dto.startTime, dto.endTime);

    const schedule = this.scheduleRepository.create({
      calendar: { id: calendarId },
      dayOfWeek: dto.dayOfWeek,
      startTime: dto.startTime,
      endTime: dto.endTime,
    });

    const saved = await this.scheduleRepository.save(schedule);
    this.logger.debug(`Schedule created: ${saved.id} for calendar: ${calendarId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_CREATED,
      resourceType: 'availability_schedule',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, dayOfWeek: dto.dayOfWeek },
    });

    return this.toScheduleResponse(saved);
  }

  async deleteSchedule(calendarId: string, scheduleId: string, userId: string): Promise<void> {
    const schedule = await this.scheduleRepository.findOne({
      where: { id: scheduleId, calendar: { id: calendarId } },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule not found');
    }

    await this.scheduleRepository.delete(scheduleId);
    this.logger.debug(`Schedule deleted: ${scheduleId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_DELETED,
      resourceType: 'availability_schedule',
      resourceId: scheduleId,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, dayOfWeek: schedule.dayOfWeek },
    });
  }

  async bulkSetSchedules(
    calendarId: string,
    userId: string,
    dto: BulkSetSchedulesDto,
  ): Promise<ScheduleResponseDto[]> {
    for (const schedule of dto.schedules) {
      this.validateTimeRange(schedule.startTime, schedule.endTime);
    }

    const queryRunner = this.scheduleRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let saved: AvailabilitySchedule[];

    try {
      await queryRunner.manager.delete(AvailabilitySchedule, {
        calendar: { id: calendarId },
      });

      const newSchedules = dto.schedules.map((s) =>
        queryRunner.manager.create(AvailabilitySchedule, {
          calendar: { id: calendarId },
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
        }),
      );

      saved = await queryRunner.manager.save(newSchedules);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(`Bulk set ${saved.length} schedules for calendar: ${calendarId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULES_BULK_SET,
      resourceType: 'availability_schedule',
      resourceId: calendarId,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, scheduleCount: saved.length },
    });

    return saved.map(this.toScheduleResponse);
  }

  private validateTimeRange(startTime: string, endTime: string): void {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      throw new BadRequestException('Invalid time format. Use HH:mm');
    }

    if (startTime >= endTime) {
      throw new BadRequestException('endTime must be greater than startTime');
    }
  }

  private toScheduleResponse = (schedule: AvailabilitySchedule): ScheduleResponseDto => ({
    id: schedule.id,
    dayOfWeek: schedule.dayOfWeek,
    startTime: schedule.startTime.slice(0, 5),
    endTime: schedule.endTime.slice(0, 5),
    createdAt: schedule.createdAt,
  });
}
