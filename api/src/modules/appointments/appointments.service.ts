import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { Appointment } from './entities/appointment.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { rrulestr, RRule } from 'rrule';
import { DateTime } from 'luxon';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,

    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,
  ) {}

  async create(calendarId: string, dto: CreateAppointmentDto) {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
      relations: ['icon', 'icon.calendar', 'icon.calendar.organization'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    const start = DateTime.fromISO(dto.start, { zone: 'utc' });
    const end = DateTime.fromISO(dto.end, { zone: 'utc' });

    if (!start.isValid || !end.isValid || start >= end) {
      throw new BadRequestException('Invalid start or end time');
    }

    const startJS = start.toJSDate();
    const endJS = end.toJSDate();

    const durationInMinutes = end.diff(start, 'minutes').minutes;
    if (
      calendar.allowedSlotSizes &&
      calendar.allowedSlotSizes.length > 0 &&
      !calendar.allowedSlotSizes.includes(Math.round(durationInMinutes))
    ) {
      throw new BadRequestException(
        `Appointment duration of ${durationInMinutes} minutes is not allowed. Allowed durations: ${calendar.allowedSlotSizes.join(', ')}`,
      );
    }

    const segments = await this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
    });

    const isInsideTimeSegments = segments.some((segment) => {
      let rruleObj: RRule;
      try {
        rruleObj = rrulestr(segment.rrule) as RRule;
      } catch {
        return false;
      }

      const dayStart = start.startOf('day').toJSDate();
      const dayEnd = start.endOf('day').toJSDate();
      const occurrences = rruleObj.between(dayStart, dayEnd, true);

      const [startHour, startMinute] = segment.startTime.split(':').map(Number);
      const [endHour, endMinute] = segment.endTime.split(':').map(Number);

      return occurrences.some((occurrence) => {
        const segmentStart = DateTime.fromJSDate(occurrence)
          .setZone('utc')
          .set({
            hour: startHour,
            minute: startMinute,
            second: 0,
            millisecond: 0,
          })
          .toJSDate();

        const segmentEnd = DateTime.fromJSDate(occurrence)
          .setZone('utc')
          .set({ hour: endHour, minute: endMinute, second: 0, millisecond: 0 })
          .toJSDate();

        return startJS >= segmentStart && endJS <= segmentEnd;
      });
    });

    if (!isInsideTimeSegments) {
      throw new BadRequestException(
        'Appointment does not fall within any defined time segment',
      );
    }

    const overlapping = await this.appointmentRepo.findOne({
      where: {
        calendar: { id: calendarId },
        start: LessThan(endJS),
        end: MoreThan(startJS),
      },
    });

    if (overlapping) {
      throw new BadRequestException(
        'Appointment overlaps with another booking',
      );
    }

    const appointment = this.appointmentRepo.create({
      calendar,
      start: startJS,
      end: endJS,
      formStepsData: dto.formStepsData,
    });

    return this.appointmentRepo.save(appointment);
  }

  async list(
    calendarId: string,
    query: PaginateQuery,
  ): Promise<Paginated<Appointment>> {
    const qb = this.appointmentRepo
      .createQueryBuilder('appointment')
      .where('appointment.calendarId = :calendarId', { calendarId });

    return paginate(query, qb, {
      sortableColumns: ['start', 'end', 'createdAt', 'updatedAt'],
      searchableColumns: [],
      defaultSortBy: [['start', 'DESC']],
    });
  }
}
