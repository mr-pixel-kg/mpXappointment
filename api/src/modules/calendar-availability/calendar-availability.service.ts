import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { parse } from 'date-fns';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AvailabilityScheduleResponseDto } from './dto/availability-schedule-response.dto';
import { BulkSetAvailabilitySchedulesDto } from './dto/bulk-set-availability-schedules.dto';
import { CreateAvailabilityScheduleDto } from './dto/create-availability-schedule.dto';
import { UpdateAvailabilityScheduleDto } from './dto/update-availability-schedule.dto';
import { CalendarAvailabilitySchedule } from './entities/calendar-availability-schedule.entity';

@Injectable()
export class CalendarAvailabilityService {
  private readonly logger = new Logger(CalendarAvailabilityService.name);

  constructor(
    @InjectRepository(CalendarAvailabilitySchedule)
    private readonly scheduleRepository: Repository<CalendarAvailabilitySchedule>,
    private readonly auditService: AuditService,
  ) {}

  async getSchedules(calendarId: string): Promise<AvailabilityScheduleResponseDto[]> {
    const schedules = await this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });

    return schedules.map(this.toScheduleResponse);
  }

  async createSchedule(
    calendarId: string,
    userId: string,
    dto: CreateAvailabilityScheduleDto,
  ): Promise<AvailabilityScheduleResponseDto> {
    this.validateTimeRange(dto.startTime, dto.endTime);

    const schedule = this.scheduleRepository.create({
      calendar: { id: calendarId },
      dayOfWeek: dto.dayOfWeek,
      startTime: dto.startTime,
      endTime: dto.endTime,
      isActive: dto.isActive ?? true,
    });

    const saved = await this.scheduleRepository.save(schedule);
    this.logger.debug(`Schedule created: ${saved.id} for calendar: ${calendarId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_CREATED,
      resourceType: 'calendar_availability_schedule',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, dayOfWeek: dto.dayOfWeek },
    });

    return this.toScheduleResponse(saved);
  }

  async updateSchedule(
    calendarId: string,
    scheduleId: string,
    userId: string,
    dto: UpdateAvailabilityScheduleDto,
  ): Promise<AvailabilityScheduleResponseDto> {
    const schedule = await this.scheduleRepository.findOne({
      where: { id: scheduleId, calendar: { id: calendarId } },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule not found');
    }

    const startTime = dto.startTime ?? schedule.startTime;
    const endTime = dto.endTime ?? schedule.endTime;
    this.validateTimeRange(startTime, endTime);

    const changes: Record<string, { old: unknown; new: unknown }> = {};
    if (dto.startTime && dto.startTime !== schedule.startTime) {
      changes.startTime = { old: schedule.startTime, new: dto.startTime };
    }
    if (dto.endTime && dto.endTime !== schedule.endTime) {
      changes.endTime = { old: schedule.endTime, new: dto.endTime };
    }
    if (dto.isActive !== undefined && dto.isActive !== schedule.isActive) {
      changes.isActive = { old: schedule.isActive, new: dto.isActive };
    }

    await this.scheduleRepository.update(scheduleId, dto);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_UPDATED,
        resourceType: 'calendar_availability_schedule',
        resourceId: scheduleId,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { calendarId },
      });
    }

    const updated = await this.scheduleRepository.findOneOrFail({ where: { id: scheduleId } });
    return this.toScheduleResponse(updated);
  }

  async deleteSchedule(calendarId: string, scheduleId: string, userId: string): Promise<void> {
    const schedule = await this.scheduleRepository.findOne({
      where: { id: scheduleId, calendar: { id: calendarId } },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule not found');
    }

    await this.scheduleRepository.softDelete(scheduleId);
    this.logger.debug(`Schedule deleted: ${scheduleId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULE_DELETED,
      resourceType: 'calendar_availability_schedule',
      resourceId: scheduleId,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, dayOfWeek: schedule.dayOfWeek },
    });
  }

  async bulkSetSchedules(
    calendarId: string,
    userId: string,
    dto: BulkSetAvailabilitySchedulesDto,
  ): Promise<AvailabilityScheduleResponseDto[]> {
    for (const schedule of dto.schedules) {
      this.validateTimeRange(schedule.startTime, schedule.endTime);
    }

    const queryRunner = this.scheduleRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.softDelete(CalendarAvailabilitySchedule, {
        calendar: { id: calendarId },
      });

      const newSchedules = dto.schedules.map((s) =>
        queryRunner.manager.create(CalendarAvailabilitySchedule, {
          calendar: { id: calendarId },
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          isActive: s.isActive ?? true,
        }),
      );

      const saved = await queryRunner.manager.save(newSchedules);
      await queryRunner.commitTransaction();

      this.logger.debug(`Bulk set ${saved.length} schedules for calendar: ${calendarId}`);

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.CALENDAR_AVAILABILITY.SCHEDULES_BULK_SET,
        resourceType: 'calendar_availability_schedule',
        resourceId: calendarId,
        status: AuditStatus.SUCCESS,
        metadata: { calendarId, scheduleCount: saved.length },
      });

      return saved.map(this.toScheduleResponse);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private validateTimeRange(startTime: string, endTime: string): void {
    const start = parse(startTime, 'HH:mm', new Date());
    const end = parse(endTime, 'HH:mm', new Date());

    if (start >= end) {
      throw new BadRequestException('startTime must be before endTime');
    }
  }

  private toScheduleResponse = (
    schedule: CalendarAvailabilitySchedule,
  ): AvailabilityScheduleResponseDto => ({
    id: schedule.id,
    dayOfWeek: schedule.dayOfWeek,
    startTime: schedule.startTime.slice(0, 5),
    endTime: schedule.endTime.slice(0, 5),
    isActive: schedule.isActive,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,
  });
}
