import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { RRule, rrulestr } from 'rrule';
import { addMinutes } from 'date-fns';
import { TimeSegmentDto } from '@/modules/time-segments/dto/time-segment.dto';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { DateTime } from 'luxon';
import { validateSync } from 'class-validator';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { PluginManagerService } from '@/plugins/services/plugin-manager.service';

@Injectable()
export class TimeSegmentsService {
  private readonly logger = new Logger(TimeSegmentsService.name);

  constructor(
    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,
    private readonly pluginManager: PluginManagerService,
  ) {}

  async getAvailableSlots(
    calendarId: string,
    fromIso: string,
    toIso: string,
    slotSizeMinutes = 30,
  ): Promise<{ start: Date; end: Date }[]> {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
      relations: ['timeSegments', 'organization'],
    });

    if (!calendar) throw new NotFoundException('Calendar not found');

    const segments = await this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
    });

    const fromDt = DateTime.fromISO(fromIso, { zone: 'utc' });
    const toDt = DateTime.fromISO(toIso, { zone: 'utc' });

    if (!fromDt.isValid || !toDt.isValid)
      throw new BadRequestException('Invalid from or to date format');

    const fromDate = fromDt.toJSDate();
    const toDate = toDt.toJSDate();

    const appointments = await this.appointmentRepo.find({
      where: {
        calendar: { id: calendarId },
        start: Between(fromDate, toDate),
      },
    });

    this.logger.debug(
      `Found ${appointments.length} local appointments for calendar ${calendarId}`,
    );

    const externalAppointments = await this.fetchExternalAppointments(
      calendarId,
      calendar.organization?.id || '',
      fromDate,
      toDate,
    );

    this.logger.debug(
      `Found ${externalAppointments.length} external appointments that will block slots`,
    );

    const allBlockingAppointments = [...appointments, ...externalAppointments];

    this.logger.debug(
      `Total blocking appointments: ${allBlockingAppointments.length} (${appointments.length} local + ${externalAppointments.length} external)`,
    );

    const slots: { start: Date; end: Date }[] = [];

    for (const segment of segments) {
      let rruleObj: RRule;
      try {
        rruleObj = rrulestr(segment.rrule) as RRule;
      } catch {
        throw new BadRequestException(`Invalid RRULE: ${segment.rrule}`);
      }

      const occurrences = rruleObj.between(fromDate, toDate, true);

      const [startHour, startMinute] = segment.startTime.split(':').map(Number);
      const [endHour, endMinute] = segment.endTime.split(':').map(Number);

      for (const occurrence of occurrences) {
        const segmentStart = new Date(
          Date.UTC(
            occurrence.getUTCFullYear(),
            occurrence.getUTCMonth(),
            occurrence.getUTCDate(),
            startHour,
            startMinute,
            0,
            0,
          ),
        );

        const segmentEnd = new Date(
          Date.UTC(
            occurrence.getUTCFullYear(),
            occurrence.getUTCMonth(),
            occurrence.getUTCDate(),
            endHour,
            endMinute,
            0,
            0,
          ),
        );

        let slotStart = segmentStart;
        while (addMinutes(slotStart, slotSizeMinutes) <= segmentEnd) {
          const slotEnd = addMinutes(slotStart, slotSizeMinutes);

          const overlaps = allBlockingAppointments.some(
            (app) => !(slotEnd <= app.start || slotStart >= app.end),
          );

          if (!overlaps) {
            slots.push({ start: slotStart, end: slotEnd });
          }

          slotStart = slotEnd;
        }
      }
    }

    return slots.sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  async bulkUpdate(calendarId: string, dto: TimeSegmentDto[]) {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
    });
    if (!calendar) throw new NotFoundException('Calendar not found');

    const nowUTC = new Date(Date.now());
    const futureUTC = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

    const segmentsWithExpandedDates = dto.flatMap((rule) => {
      let rruleObj: RRule;
      try {
        rruleObj = rrulestr(rule.rrule) as RRule;
      } catch {
        throw new BadRequestException(`Invalid RRULE: ${rule.rrule}`);
      }

      const occurrences = rruleObj.between(nowUTC, futureUTC);
      for (const [index, item] of dto.entries()) {
        const instance = plainToInstance(TimeSegmentDto, item);
        const errors = validateSync(instance);
        if (errors.length > 0) {
          throw new BadRequestException({
            message: `Validation failed for item at index ${index}`,
            errors,
          });
        }
      }

      const [startHour, startMinute] = rule.startTime.split(':').map(Number);
      const [endHour, endMinute] = rule.endTime.split(':').map(Number);

      return occurrences.map((date) => {
        const start = new Date(date);
        start.setUTCHours(startHour, startMinute, 0, 0);

        const end = new Date(date);
        end.setUTCHours(endHour, endMinute, 0, 0);

        return { start, end, rule };
      });
    });

    segmentsWithExpandedDates.sort(
      (a, b) => a.start.getTime() - b.start.getTime(),
    );

    for (let i = 0; i < segmentsWithExpandedDates.length - 1; i++) {
      const current = segmentsWithExpandedDates[i];
      const next = segmentsWithExpandedDates[i + 1];
      if (current.end > next.start) {
        throw new BadRequestException(
          `Overlapping time segments detected between ${current.start.toISOString()} and ${next.start.toISOString()}`,
        );
      }
    }

    await this.timeSegmentRepo.delete({ calendar: { id: calendarId } });

    const newSegments = dto.map((rule) =>
      this.timeSegmentRepo.create({ ...rule, calendar }),
    );

    const savedSegments = await this.timeSegmentRepo.save(newSegments);

    return instanceToPlain(savedSegments);
  }

  async findAllByCalendar(calendarId: string) {
    return this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
      order: { startTime: 'ASC' },
    });
  }

  private async fetchExternalAppointments(
    calendarId: string,
    organizationId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<Appointment[]> {
    try {
      const fetchResults =
        await this.pluginManager.fetchAppointmentsForCalendar(
          organizationId,
          calendarId,
          fromDate,
          toDate,
        );

      const allExternalAppointments: Appointment[] = [];

      for (const result of fetchResults) {
        const externalAppointments = result.appointments.map((dto) => {
          const appointment = new Appointment();
          appointment.id = `external-${result.pluginName}-${dto.id}`;
          appointment.start = new Date(dto.startTime);
          appointment.end = new Date(dto.endTime);
          (appointment as any).metadata = {
            external: true,
            pluginName: result.pluginName,
            externalId: dto.id,
          };
          return appointment;
        });

        allExternalAppointments.push(...externalAppointments);
      }

      this.logger.debug(
        `Total external appointments for slot blocking: ${allExternalAppointments.length}`,
      );

      return allExternalAppointments;
    } catch (error) {
      this.logger.error(
        `Error fetching external appointments for calendar ${calendarId}: ${error.message}`,
      );
      return [];
    }
  }
}
