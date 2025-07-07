import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Not,
  IsNull,
  LessThan,
  MoreThan,
  DataSource,
  In,
} from 'typeorm';
import { rrulestr, RRule } from 'rrule';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import {
  Appointment,
  AppointmentStatus,
} from '@/module/appointments/entities/appointment.entity';

export interface TimeSlot {
  startDateTime: Date;
  endDateTime: Date;
}

@Injectable()
export class TimeSegmentsService {
  constructor(
    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,
    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    private readonly dataSource: DataSource,
  ) {}

  private async findCalendar(
    orgId: string,
    calendarId: string,
  ): Promise<Calendar> {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId, organization: { id: orgId } },
      relations: ['organization'],
    });
    if (!calendar) throw new NotFoundException('Calendar not found');
    return calendar;
  }

  async findById(id: string): Promise<TimeSegment | null> {
    return this.timeSegmentRepo.findOne({
      where: { id },
      relations: ['calendar', 'calendar.organization'],
    });
  }

  /**
   * Get all available time slots for a calendar within a date range
   */
  async getAvailability(
      orgId: string,
      calendarId: string,
      start: Date,
      end: Date,
  ): Promise<TimeSlot[]> {
    await this.findCalendar(orgId, calendarId);

    const segments = await this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
    });

    const bookedAppointments = await this.appointmentRepo.find({
      where: {
        calendar: { id: calendarId },
        startDateTime: LessThan(end),
        endDateTime: MoreThan(start),
        status: Not(In([AppointmentStatus.CANCELLED])),
      },
      select: ['startDateTime', 'endDateTime'],
    });

    const availableSlots = segments.flatMap((segment) =>
        this.mapSegmentToAvailability(segment, start, end),
    );

    const freeSlots = this.removeBookedSlotsFromAvailability(
        availableSlots,
        bookedAppointments,
    );

    freeSlots.sort(
        (a, b) => a.startDateTime.getTime() - b.startDateTime.getTime(),
    );

    return freeSlots;
  }

  /**
   * Generate discrete time slots of specified duration from available time
   */
  async generateDiscreteSlots(
      orgId: string,
      calendarId: string,
      start: Date,
      end: Date,
      slotDurationMinutes: number,
  ): Promise<TimeSlot[]> {
    if (start >= end) {
      throw new BadRequestException('Start time must be before end time');
    }

    if (slotDurationMinutes <= 0) {
      throw new BadRequestException('Slot duration must be positive');
    }

    const availability = await this.getAvailability(
        orgId,
        calendarId,
        start,
        end,
    );

    if (availability.length === 0) {
      return [];
    }

    const slotDurationMs = slotDurationMinutes * 60 * 1000;
    const discreteSlots: TimeSlot[] = [];

    for (const availableBlock of availability) {
      const blockSlots = this.generateSlotsFromTimeBlock(
          availableBlock,
          slotDurationMs,
      );
      discreteSlots.push(...blockSlots);
    }

    const uniqueSlots = discreteSlots.filter((slot, index, array) => {
      return !array.slice(0, index).some(existingSlot =>
          existingSlot.startDateTime.getTime() === slot.startDateTime.getTime() &&
          existingSlot.endDateTime.getTime() === slot.endDateTime.getTime()
      );
    });

    return uniqueSlots.sort(
        (a, b) => a.startDateTime.getTime() - b.startDateTime.getTime(),
    );
  }

  /**
   * Generate discrete slots from a single available time block
   */
  private generateSlotsFromTimeBlock(
      timeBlock: TimeSlot,
      slotDurationMs: number,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];
    let currentTimeMs = timeBlock.startDateTime.getTime();
    const endTimeMs = timeBlock.endDateTime.getTime();

    while (currentTimeMs + slotDurationMs <= endTimeMs) {
      const slotStartTime = new Date(currentTimeMs);
      const slotEndTime = new Date(currentTimeMs + slotDurationMs);

      slots.push({
        startDateTime: slotStartTime,
        endDateTime: slotEndTime,
      });

      currentTimeMs += slotDurationMs;
    }

    return slots;
  }

  /**
   * Remove booked appointments from available time slots using interval subtraction
   */
  private removeBookedSlotsFromAvailability(
      availableSlots: TimeSlot[],
      bookedAppointments: { startDateTime: Date; endDateTime: Date }[],
  ): TimeSlot[] {
    if (bookedAppointments.length === 0) {
      return availableSlots;
    }

    let result: TimeSlot[] = [];

    for (const slot of availableSlots) {
      let intervals = [{ start: slot.startDateTime, end: slot.endDateTime }];

      for (const appointment of bookedAppointments) {
        intervals = this.subtractIntervalFromIntervals(
            intervals,
            appointment.startDateTime,
            appointment.endDateTime
        );
      }

      for (const interval of intervals) {
        if (interval.start < interval.end) {
          result.push({
            startDateTime: interval.start,
            endDateTime: interval.end,
          });
        }
      }
    }

    return result;
  }

  /**
   * Subtract a time interval from a list of intervals
   */
  private subtractIntervalFromIntervals(
      intervals: { start: Date; end: Date }[],
      subtractStart: Date,
      subtractEnd: Date,
  ): { start: Date; end: Date }[] {
    const result: { start: Date; end: Date }[] = [];

    for (const interval of intervals) {
      if (subtractEnd <= interval.start || subtractStart >= interval.end) {
        result.push(interval);
        continue;
      }

      if (interval.start < subtractStart) {
        result.push({
          start: interval.start,
          end: new Date(Math.min(interval.end.getTime(), subtractStart.getTime())),
        });
      }

      if (interval.end > subtractEnd) {
        result.push({
          start: new Date(Math.max(interval.start.getTime(), subtractEnd.getTime())),
          end: interval.end,
        });
      }

    }

    return result;
  }

  /**
   * Map a time segment to available time slots, handling recurrence
   */
  private mapSegmentToAvailability(
      segment: TimeSegment,
      start: Date,
      end: Date,
  ): TimeSlot[] {
    if (!segment.recurrence) {
      return this.checkNonRecurringSegment(segment, start, end);
    }

    try {
      const rule = rrulestr(segment.recurrence);
      const occurrences = rule.between(start, end, true);

      const slots: TimeSlot[] = [];

      for (const occurrence of occurrences) {
        const slot = this.createSlotFromOccurrence(
            segment,
            occurrence,
            start,
            end,
        );
        if (slot) {
          slots.push(slot);
        }
      }

      return slots;
    } catch (error) {
      console.error('Error parsing recurrence rule:', error);
      return this.checkNonRecurringSegment(segment, start, end);
    }
  }

  /**
   * Create a time slot from a recurring segment occurrence
   */
  private createSlotFromOccurrence(
      segment: TimeSegment,
      occurrence: Date,
      globalStart: Date,
      globalEnd: Date,
  ): TimeSlot | null {
    const segmentStart = segment.startDateTime;
    const segmentEnd = segment.endDateTime;

    const segmentDuration = segmentEnd.getTime() - segmentStart.getTime();

    const occurrenceStart = new Date(
        occurrence.getFullYear(),
        occurrence.getMonth(),
        occurrence.getDate(),
        segmentStart.getHours(),
        segmentStart.getMinutes(),
        segmentStart.getSeconds(),
        segmentStart.getMilliseconds(),
    );

    const occurrenceEnd = new Date(occurrenceStart.getTime() + segmentDuration);

    const clippedStart = new Date(
        Math.max(occurrenceStart.getTime(), globalStart.getTime()),
    );
    const clippedEnd = new Date(
        Math.min(occurrenceEnd.getTime(), globalEnd.getTime()),
    );

    if (clippedStart < clippedEnd) {
      return {
        startDateTime: clippedStart,
        endDateTime: clippedEnd,
      };
    }

    return null;
  }

  /**
   * Check non-recurring segment against date range
   */
  private checkNonRecurringSegment(
      segment: TimeSegment,
      start: Date,
      end: Date,
  ): TimeSlot[] {
    const clippedStart = new Date(
        Math.max(segment.startDateTime.getTime(), start.getTime()),
    );
    const clippedEnd = new Date(
        Math.min(segment.endDateTime.getTime(), end.getTime()),
    );

    if (clippedStart < clippedEnd) {
      return [
        {
          startDateTime: clippedStart,
          endDateTime: clippedEnd,
        },
      ];
    }

    return [];
  }
  /**
   * Check if two time ranges overlap
   */
  private isOverlapping(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return start1 < end2 && start2 < end1;
  }


  private async validateTimeSegment(segment: TimeSegment): Promise<void> {
    this.validateDates(segment.startDateTime, segment.endDateTime);
    const recurrence = this.validateRecurrence(segment.recurrence);
    await this.checkOverlap(segment, recurrence);
  }

  private validateDates(start: Date, end: Date): void {
    if (start >= end)
      throw new BadRequestException('Start time must be before end time');
  }

  private validateRecurrence(recurrence: string | null): RRule | null {
    if (!recurrence) return null;
    try {
      return rrulestr(recurrence);
    } catch {
      throw new BadRequestException('Invalid recurrence format');
    }
  }

  private async checkOverlap(
    segment: TimeSegment,
    recurrence: RRule | null,
  ): Promise<void> {
    const whereCondition = {
      calendar: { id: segment.calendar.id },
      startDateTime: LessThan(segment.endDateTime),
      endDateTime: MoreThan(segment.startDateTime),
      recurrence: recurrence ? Not(IsNull()) : IsNull(),
      ...(segment.id ? { id: Not(segment.id) } : {}),
    };
    const overlapCount = await this.timeSegmentRepo.count({
      where: whereCondition,
    });
    if (overlapCount > 0)
      throw new BadRequestException(
        'Time segment overlaps with an existing segment',
      );
  }

  async replaceAll(
    orgId: string,
    calendarId: string,
    segmentsDto: CreateTimeSegmentDto[],
  ): Promise<TimeSegment[]> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const calendar = await this.findCalendar(orgId, calendarId);

      for (const dto of segmentsDto) {
        this.validateDates(dto.startDateTime, dto.endDateTime);
        if (dto.recurrence) this.validateRecurrence(dto.recurrence);
      }

      this.validateSegmentsNoOverlap(segmentsDto);

      await queryRunner.manager.delete(TimeSegment, {
        calendar: { id: calendarId },
      });

      if (segmentsDto.length === 0) {
        await queryRunner.commitTransaction();
        return [];
      }

      const newSegments = segmentsDto.map((dto) =>
        this.timeSegmentRepo.create({
          startDateTime: dto.startDateTime,
          endDateTime: dto.endDateTime,
          recurrence: dto.recurrence,
          calendar,
        }),
      );

      await queryRunner.manager.save(TimeSegment, newSegments);
      await queryRunner.commitTransaction();
      return this.findAll(orgId, calendarId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error in replaceAll:', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private validateSegmentsNoOverlap(segments: CreateTimeSegmentDto[]): void {
    const intervals = segments.map((s) => ({
      start: s.startDateTime.getTime(),
      end: s.endDateTime.getTime(),
    }));

    intervals.sort((a, b) => a.start - b.start);

    for (let i = 1; i < intervals.length; i++) {
      if (intervals[i].start < intervals[i - 1].end) {
        throw new BadRequestException(
          'Provided time segments overlap each other',
        );
      }
    }
  }

  async findAll(orgId: string, calendarId: string): Promise<TimeSegment[]> {
    await this.findCalendar(orgId, calendarId);
    return this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
      order: { startDateTime: 'ASC' },
    });
  }
}
