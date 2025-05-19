import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull, LessThan, MoreThan } from 'typeorm';
import { rrulestr, RRule } from 'rrule';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { UpdateTimeSegmentDto } from './dto/update-time-segment.dto';

@Injectable()
export class TimeSegmentsService {
  constructor(
    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,
    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,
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
    return this.timeSegmentRepo.findOne({ where: { id } });
  }

  async getAvailability(
    orgId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<Array<{ startDateTime: Date; endDateTime: Date }>> {
    await this.findCalendar(orgId, calendarId);
    const segments = await this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
    });
    const availability = segments.flatMap((segment) =>
      this.mapSegmentToAvailability(segment, start, end),
    );
    availability.sort(
      (a, b) => a.startDateTime.getTime() - b.startDateTime.getTime(),
    );
    return availability;
  }

  async generateDiscreteSlots(
    orgId: string,
    calendarId: string,
    start: Date,
    end: Date,
    slotDurationMinutes: number,
  ): Promise<Array<{ startDateTime: Date; endDateTime: Date }>> {
    const availability = await this.getAvailability(
      orgId,
      calendarId,
      start,
      end,
    );

    const slotDurationMs = slotDurationMinutes * 60 * 1000;

    const slots: Array<{ startDateTime: Date; endDateTime: Date }> = [];

    for (const segment of availability) {
      let slotStart = new Date(segment.startDateTime);
      const segmentEnd = segment.endDateTime;

      while (slotStart.getTime() + slotDurationMs <= segmentEnd.getTime()) {
        const slotEnd = new Date(slotStart.getTime() + slotDurationMs);

        slots.push({
          startDateTime: new Date(slotStart),
          endDateTime: slotEnd,
        });

        slotStart = slotEnd;
      }
    }

    return slots;
  }

  private mapSegmentToAvailability(
    segment: TimeSegment,
    start: Date,
    end: Date,
  ): Array<{ startDateTime: Date; endDateTime: Date }> {
    if (!segment.recurrence)
      return this.checkNonRecurringSegment(segment, start, end);
    const rule = rrulestr(segment.recurrence);
    const duration =
      segment.endDateTime.getTime() - segment.startDateTime.getTime();
    return rule.between(start, end, true).map((occurrence) => ({
      startDateTime: occurrence,
      endDateTime: new Date(occurrence.getTime() + duration),
    }));
  }

  private checkNonRecurringSegment(
    segment: TimeSegment,
    start: Date,
    end: Date,
  ): Array<{ startDateTime: Date; endDateTime: Date }> {
    return segment.startDateTime <= end && segment.endDateTime >= start
      ? [
          {
            startDateTime: segment.startDateTime,
            endDateTime: segment.endDateTime,
          },
        ]
      : [];
  }

  async create(
    orgId: string,
    calendarId: string,
    dto: CreateTimeSegmentDto,
  ): Promise<TimeSegment> {
    const calendar = await this.findCalendar(orgId, calendarId);
    const timeSegment = this.timeSegmentRepo.create({ ...dto, calendar });
    await this.validateTimeSegment(timeSegment);
    return this.timeSegmentRepo.save(timeSegment);
  }

  async update(
    orgId: string,
    calendarId: string,
    id: string,
    dto: UpdateTimeSegmentDto,
  ): Promise<TimeSegment> {
    const segment = await this.findById(id);
    if (!segment) throw new NotFoundException('Time segment not found');
    Object.assign(segment, dto);
    await this.validateTimeSegment(segment);
    return this.timeSegmentRepo.save(segment);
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

  async remove(id: string): Promise<void> {
    const segment = await this.findById(id);
    if (!segment) throw new NotFoundException('Time segment not found');
    await this.timeSegmentRepo.remove(segment);
  }

  async findAll(orgId: string, calendarId: string): Promise<TimeSegment[]> {
    await this.findCalendar(orgId, calendarId);
    return this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
      order: { startDateTime: 'ASC' },
    });
  }
}
