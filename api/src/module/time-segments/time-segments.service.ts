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
    private readonly timeSegmentRepository: Repository<TimeSegment>,

    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
  ) {}

  /**
   * validates existence calendar by org and calendar ids
   * @throws NotFoundException if calendar not found
   */
  private async findCalendar(
    orgId: string,
    calendarId: string,
  ): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId, organization: { id: orgId } },
      relations: ['organization'],
    });
    if (!calendar) {
      throw new NotFoundException('Calendar not found for this organization');
    }
    return calendar;
  }

  async findById(id: string): Promise<TimeSegment | null> {
    return this.timeSegmentRepository.findOne({ where: { id } });
  }


  async create(
    orgId: string,
    calendarId: string,
    dto: CreateTimeSegmentDto,
  ): Promise<TimeSegment> {
    const calendar = await this.findCalendar(orgId, calendarId);
    const timeSegment = this.timeSegmentRepository.create({ ...dto, calendar });
    await this.validateTimeSegment(timeSegment);
    return this.timeSegmentRepository.save(timeSegment);
  }


  async findAll(orgId: string, calendarId: string): Promise<TimeSegment[]> {
    await this.findCalendar(orgId, calendarId);
    return this.timeSegmentRepository.find({
      where: { calendar: { id: calendarId } },
      order: { startDateTime: 'ASC' },
    });
  }

  /**
   * Retrieves a single time segment by id
   * @throws NotFoundException if not found
   */
  async findOne(
    orgId: string,
    calendarId: string,
    id: string,
  ): Promise<TimeSegment> {
    await this.findCalendar(orgId, calendarId);
    const segment = await this.timeSegmentRepository.findOne({
      where: { id, calendar: { id: calendarId } },
    });
    if (!segment) {
      throw new NotFoundException('Time segment not found for this calendar');
    }
    return segment;
  }

  async update(
    orgId: string,
    calendarId: string,
    id: string,
    dto: UpdateTimeSegmentDto,
  ): Promise<TimeSegment> {
    const segment = await this.findOne(orgId, calendarId, id);
    Object.assign(segment, dto);
    await this.validateTimeSegment(segment);
    return this.timeSegmentRepository.save(segment);
  }

  async remove(orgId: string, calendarId: string, id: string): Promise<void> {
    const segment = await this.findOne(orgId, calendarId, id);
    await this.timeSegmentRepository.remove(segment);
  }

  private async validateTimeSegment(timeSegment: TimeSegment): Promise<void> {
    this.validateDates(timeSegment.startDateTime, timeSegment.endDateTime);
    const recurrence = this.validateRecurrence(timeSegment.recurrence);
    await this.checkOverlap(timeSegment, recurrence);
  }

  private validateDates(startDateTime: Date, endDateTime: Date): void {
    if (startDateTime >= endDateTime) {
      throw new BadRequestException('Start time must be before end time');
    }
  }

  private validateRecurrence(recurrence: string | null): RRule | null {
    if (!recurrence) return null;
    try {
      return rrulestr(recurrence);
    } catch (error) {
      throw new BadRequestException(
        `Invalid recurrence format: ${error.message}`,
      );
    }
  }


  private async checkOverlap(
    timeSegment: TimeSegment,
    recurrence: RRule | null,
  ): Promise<void> {
    const whereCondition = {
      calendar: { id: timeSegment.calendar.id },
      startDateTime: LessThan(timeSegment.endDateTime),
      endDateTime: MoreThan(timeSegment.startDateTime),
      recurrence: recurrence ? Not(IsNull()) : IsNull(),
      ...(timeSegment.id ? { id: Not(timeSegment.id) } : {}),
    };

    const overlapCount = await this.timeSegmentRepository.count({
      where: whereCondition,
    });

    if (overlapCount > 0) {
      this.throwOverlapError(!!recurrence);
    }
  }


  private throwOverlapError(isRecurring: boolean): never {
    const type = isRecurring ? 'recurring' : 'one-time';
    throw new BadRequestException(
      `Time segment overlaps with an existing ${type} segment.`,
    );
  }
}
