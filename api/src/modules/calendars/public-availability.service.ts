import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { CalendarAvailabilitySchedule } from '../calendar-availability/entities/calendar-availability-schedule.entity';
import { DayOfWeek } from '../calendar-availability/enums/day-of-week.enum';
import { PublicAvailabilityQueryDto } from './dto/public-availability-query.dto';
import {
  AvailabilitySlotDto,
  PublicAvailabilityResponseDto,
  WeeklyScheduleDto,
} from './dto/public-availability-response.dto';
import { CalendarForm } from './entities/calendar-form.entity';

@Injectable()
export class PublicAvailabilityService {
  private static readonly MAX_DATE_RANGE_DAYS = 31;
  private static readonly DAY_OF_WEEK_MAP: DayOfWeek[] = [
    DayOfWeek.SUNDAY,
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
    DayOfWeek.SATURDAY,
  ];

  constructor(
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @InjectRepository(CalendarAvailabilitySchedule)
    private readonly scheduleRepository: Repository<CalendarAvailabilitySchedule>,
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
  ) {}

  async getAvailability(
    calendarFormId: string,
    query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> {
    const calendarForm = await this.validateCalendarForm(calendarFormId);
    const calendar = calendarForm.calendar;

    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);
    const slotDuration = query.slotDuration ?? 30;

    this.validateDateRange(startDate, endDate);

    const schedules = await this.getWeeklySchedules(calendar.id);
    const appointments = await this.getBookedAppointments(calendar.id, startDate, endDate);
    const availableSlots = this.computeAvailableSlots(
      schedules,
      appointments,
      startDate,
      endDate,
      slotDuration,
    );

    return {
      calendar: {
        id: calendar.id,
        name: calendar.name,
        slug: calendar.slug,
      },
      startDate: query.startDate,
      endDate: query.endDate,
      slotDuration,
      weeklySchedule: schedules.map(this.toWeeklyScheduleDto),
      availableSlots,
    };
  }

  private async validateCalendarForm(calendarFormId: string): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar'],
    });

    if (!calendarForm) {
      throw new NotFoundException('Booking form not found');
    }

    if (!calendarForm.isActive) {
      throw new BadRequestException('This booking form is not currently available');
    }

    if (!calendarForm.calendar.isActive) {
      throw new BadRequestException('This calendar is not currently accepting bookings');
    }

    return calendarForm;
  }

  private validateDateRange(startDate: Date, endDate: Date): void {
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    if (endDate < startDate) {
      throw new BadRequestException('endDate must be greater than or equal to startDate');
    }

    const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays > PublicAvailabilityService.MAX_DATE_RANGE_DAYS) {
      throw new BadRequestException(
        `Date range cannot exceed ${PublicAvailabilityService.MAX_DATE_RANGE_DAYS} days`,
      );
    }
  }

  private async getWeeklySchedules(calendarId: string): Promise<CalendarAvailabilitySchedule[]> {
    return this.scheduleRepository.find({
      where: {
        calendar: { id: calendarId },
        isActive: true,
      },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });
  }

  private async getBookedAppointments(
    calendarId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Appointment[]> {
    const rangeStart = new Date(startDate);
    rangeStart.setUTCHours(0, 0, 0, 0);

    const rangeEnd = new Date(endDate);
    rangeEnd.setUTCHours(23, 59, 59, 999);

    return this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.calendarId = :calendarId', { calendarId })
      .andWhere('appointment.status != :cancelled', {
        cancelled: AppointmentStatus.CANCELLED,
      })
      .andWhere('appointment.deletedAt IS NULL')
      .andWhere('appointment.start < :rangeEnd', { rangeEnd })
      .andWhere('appointment.end > :rangeStart', { rangeStart })
      .select(['appointment.id', 'appointment.start', 'appointment.end'])
      .getMany();
  }

  private computeAvailableSlots(
    schedules: CalendarAvailabilitySchedule[],
    appointments: Appointment[],
    startDate: Date,
    endDate: Date,
    slotDuration: number,
  ): AvailabilitySlotDto[] {
    const slots: AvailabilitySlotDto[] = [];
    const schedulesByDay = this.groupSchedulesByDay(schedules);
    const now = new Date();

    const currentDate = new Date(startDate);
    currentDate.setUTCHours(0, 0, 0, 0);

    const rangeEnd = new Date(endDate);
    rangeEnd.setUTCHours(23, 59, 59, 999);

    while (currentDate <= rangeEnd) {
      const dayOfWeek = PublicAvailabilityService.DAY_OF_WEEK_MAP[currentDate.getUTCDay()];
      const daySchedules = schedulesByDay.get(dayOfWeek) || [];

      for (const schedule of daySchedules) {
        const windowStart = this.createDateTimeFromTime(currentDate, schedule.startTime);
        const windowEnd = this.createDateTimeFromTime(currentDate, schedule.endTime);

        let slotStart = new Date(windowStart);

        while (slotStart.getTime() + slotDuration * 60000 <= windowEnd.getTime()) {
          const slotEnd = new Date(slotStart.getTime() + slotDuration * 60000);

          if (slotStart > now && !this.hasConflict(slotStart, slotEnd, appointments)) {
            slots.push({
              date: this.formatDate(currentDate),
              start: slotStart.toISOString(),
              end: slotEnd.toISOString(),
            });
          }

          slotStart = slotEnd;
        }
      }

      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    return slots;
  }

  private groupSchedulesByDay(
    schedules: CalendarAvailabilitySchedule[],
  ): Map<DayOfWeek, CalendarAvailabilitySchedule[]> {
    const map = new Map<DayOfWeek, CalendarAvailabilitySchedule[]>();

    for (const schedule of schedules) {
      const existing = map.get(schedule.dayOfWeek) || [];
      existing.push(schedule);
      map.set(schedule.dayOfWeek, existing);
    }

    return map;
  }

  private createDateTimeFromTime(date: Date, time: string): Date {
    const [hours, minutes] = time.split(':').map(Number);
    const result = new Date(date);
    result.setUTCHours(hours, minutes, 0, 0);
    return result;
  }

  private hasConflict(slotStart: Date, slotEnd: Date, appointments: Appointment[]): boolean {
    return appointments.some((apt) => apt.start < slotEnd && apt.end > slotStart);
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private toWeeklyScheduleDto = (schedule: CalendarAvailabilitySchedule): WeeklyScheduleDto => ({
    dayOfWeek: schedule.dayOfWeek,
    startTime: schedule.startTime.slice(0, 5),
    endTime: schedule.endTime.slice(0, 5),
  });
}
