import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {Repository, Not, IsNull, LessThan, MoreThan, DataSource} from 'typeorm';
import { rrulestr, RRule } from 'rrule';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { UpdateTimeSegmentDto } from './dto/update-time-segment.dto';
import { Appointment } from '@/module/appointments/entities/appointment.entity';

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
    const bookedAppointments = await this.appointmentRepo.find({
      where: {
        calendar: { id: calendarId },
        startDateTime: LessThan(end),
        endDateTime: MoreThan(start),
      },
    });
    const availability = segments.flatMap((segment) =>
      this.mapSegmentToAvailability(segment, start, end),
    );
    const freeSlots = availability.flatMap((slot) =>
      this.splitSegment(slot, bookedAppointments),
    );
    freeSlots.sort(
      (a, b) => a.startDateTime.getTime() - b.startDateTime.getTime(),
    );
    return freeSlots;
  }

  private splitSegment(
    segment: { startDateTime: Date; endDateTime: Date },
    bookedAppointments: Array<{ startDateTime: Date; endDateTime: Date }>,
  ): Array<{ startDateTime: Date; endDateTime: Date }> {
    const freeSlots: Array<{ startDateTime: Date; endDateTime: Date }> = [
      segment,
    ];
    for (const appointment of bookedAppointments) {
      for (let i = 0; i < freeSlots.length; i++) {
        const slot = freeSlots[i];
        if (
          !this.isOverlapping(
            slot.startDateTime,
            slot.endDateTime,
            appointment.startDateTime,
            appointment.endDateTime,
          )
        )
          continue;
        freeSlots.splice(i, 1);
        if (slot.startDateTime < appointment.startDateTime) {
          freeSlots.push({
            startDateTime: slot.startDateTime,
            endDateTime: new Date(
              Math.min(
                slot.endDateTime.getTime(),
                appointment.startDateTime.getTime(),
              ),
            ),
          });
        }
        if (slot.endDateTime > appointment.endDateTime) {
          freeSlots.push({
            startDateTime: new Date(
              Math.max(
                slot.startDateTime.getTime(),
                appointment.endDateTime.getTime(),
              ),
            ),
            endDateTime: slot.endDateTime,
          });
        }
      }
    }
    return freeSlots.sort(
      (a, b) => a.startDateTime.getTime() - b.startDateTime.getTime(),
    );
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

  private isOverlapping(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return start1 < end2 && start2 < end1;
  }

  private mapSegmentToAvailability(
    segment: TimeSegment,
    start: Date,
    end: Date,
  ): Array<{ startDateTime: Date; endDateTime: Date }> {
    if (!segment.recurrence)
      return this.checkNonRecurringSegment(segment, start, end);
    const rule = rrulestr(segment.recurrence);
    return rule
      .between(start, end, true)
      .map((occurrence) => {
        const segmentStart = segment.startDateTime;
        const segmentEnd = segment.endDateTime;
        const occurrenceStart = new Date(
          occurrence.getFullYear(),
          occurrence.getMonth(),
          occurrence.getDate(),
          segmentStart.getHours(),
          segmentStart.getMinutes(),
          segmentStart.getSeconds(),
          segmentStart.getMilliseconds(),
        );
        const occurrenceEnd = new Date(
          occurrence.getFullYear(),
          occurrence.getMonth(),
          occurrence.getDate(),
          segmentEnd.getHours(),
          segmentEnd.getMinutes(),
          segmentEnd.getSeconds(),
          segmentEnd.getMilliseconds(),
        );
        const clippedStart = occurrenceStart > start ? occurrenceStart : start;
        const clippedEnd = occurrenceEnd < end ? occurrenceEnd : end;
        if (clippedEnd > clippedStart) {
          return { startDateTime: clippedStart, endDateTime: clippedEnd };
        }
        return null;
      })
      .filter(Boolean) as Array<{ startDateTime: Date; endDateTime: Date }>;
  }

  private checkNonRecurringSegment(
    segment: TimeSegment,
    start: Date,
    end: Date,
  ): Array<{ startDateTime: Date; endDateTime: Date }> {
    const clippedStart =
      segment.startDateTime > start ? segment.startDateTime : start;
    const clippedEnd = segment.endDateTime < end ? segment.endDateTime : end;
    if (clippedEnd > clippedStart) {
      return [{ startDateTime: clippedStart, endDateTime: clippedEnd }];
    }
    return [];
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
        calendar: { id: calendarId }
      });

      if (segmentsDto.length === 0) {
        await queryRunner.commitTransaction();
        return [];
      }

      const newSegments = segmentsDto.map(dto =>
          this.timeSegmentRepo.create({
            startDateTime: dto.startDateTime,
            endDateTime: dto.endDateTime,
            recurrence: dto.recurrence,
            calendar,
          })
      );

      const savedSegments = await queryRunner.manager.save(TimeSegment, newSegments);
      await queryRunner.commitTransaction();
      return savedSegments;

    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error in replaceAll:', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }


  private validateSegmentsNoOverlap(segments: CreateTimeSegmentDto[]): void {
    const intervals = segments.map(s => ({
      start: s.startDateTime.getTime(),
      end: s.endDateTime.getTime(),
    }));

    intervals.sort((a, b) => a.start - b.start);

    for (let i = 1; i < intervals.length; i++) {
      if (intervals[i].start < intervals[i - 1].end) {
        throw new BadRequestException('Provided time segments overlap each other');
      }
    }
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
