import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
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
import { PluginManagerService } from '@/plugins/services/plugin-manager.service';
import { AppointmentSyncDto } from '@/plugins/dto/appointment-sync.dto';
import { CalendarPluginConfigService } from '@/plugins/services/calendar-plugin-config.service';
import { ConflictResolution } from '@/plugins/interfaces/plugin.interface';

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,

    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,

    private readonly pluginManager: PluginManagerService,
    private readonly calendarPluginConfigService: CalendarPluginConfigService,
  ) {}

  async create(calendarId: string, dto: CreateAppointmentDto) {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
      relations: [
        'icon',
        'icon.calendar',
        'icon.calendar.organization',
        'organization',
      ],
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

    await this.checkExternalConflicts(calendarId, startJS, endJS);

    const appointment = this.appointmentRepo.create({
      calendar,
      start: startJS,
      end: endJS,
      formStepsData: dto.formStepsData,
    });

    const savedAppointment = await this.appointmentRepo.save(appointment);

    try {
      await this.syncAppointmentWithPlugins(savedAppointment, calendar);
    } catch (error) {
      this.logger.error(
        `Failed to sync appointment with plugins: ${error.message}`,
      );
    }

    return savedAppointment;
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

  private async syncAppointmentWithPlugins(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<void> {
    const organizationId = calendar.organization?.id;
    if (!organizationId) {
      this.logger.warn(
        'No organization found for calendar, skipping plugin sync',
      );
      return;
    }

    const formStepsData = appointment.formStepsData || {};
    const attendees = this.extractAttendeesFromFormData(formStepsData);
    const organizerEmail = this.extractOrganizerEmail(formStepsData, calendar);
    const startTime = appointment.start ? new Date(appointment.start) : null;
    const endTime = appointment.end ? new Date(appointment.end) : null;

    if (!startTime || isNaN(startTime.getTime())) {
      this.logger.error(
        `Invalid start time: ${appointment.start.toISOString()}`,
      );
      throw new Error('Invalid start time in appointment');
    }

    if (!endTime || isNaN(endTime.getTime())) {
      this.logger.error(`Invalid end time: ${appointment.end.toISOString()}`);
      throw new Error('Invalid end time in appointment');
    }

    const appointmentSyncDto: AppointmentSyncDto = {
      id: appointment.id,
      title: this.generateAppointmentTitle(formStepsData, calendar),
      description: this.generateAppointmentDescription(formStepsData),
      startTime,
      endTime,
      organizerEmail,
      organizationId,
      attendees,
      location: this.extractLocationFromFormData(appointment.formStepsData),
      showAs: 'busy',
      formStepsData: appointment.formStepsData,
      metadata: {
        calendarId: calendar.id,
        calendarName: calendar.name,
      },
    };

    const syncResults = await this.pluginManager.createAppointment(
      organizationId,
      appointmentSyncDto,
    );

    for (const result of syncResults) {
      if (result.success) {
        this.logger.log(
          `Successfully synced appointment ${appointment.id} with external calendar`,
        );
      } else {
        this.logger.error(
          `Failed to sync appointment ${appointment.id}: ${result.errors?.join(', ')}`,
        );
      }
    }
  }

  private extractAttendeesFromFormData(
    formStepsData: Record<string, any>,
  ): any[] {
    const attendees: any[] = [];

    const searchForEmails = (data: any, currentName?: string): void => {
      if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
          const lowerKey = key.toLowerCase();

          if (
            lowerKey.includes('email') &&
            typeof value === 'string' &&
            value.includes('@')
          ) {
            attendees.push({
              email: value,
              name: currentName || this.extractNameFromFormData(formStepsData),
              type: 'required',
            });
          }

          if (lowerKey.includes('name') && typeof value === 'string') {
            currentName = value;
          }

          if (typeof value === 'object') {
            searchForEmails(value, currentName);
          }
        }
      }
    };

    searchForEmails(formStepsData);
    return attendees;
  }

  private extractOrganizerEmail(
    formStepsData: Record<string, any>,
    calendar: Calendar,
  ): string {
    this.logger.debug(
      `Extracting organizer email for calendar: ${calendar.id}`,
    );

    const searchForOrganizerEmail = (data: any): string | null => {
      if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
          const lowerKey = key.toLowerCase();

          if (
            (lowerKey.includes('organizer') || lowerKey.includes('contact')) &&
            lowerKey.includes('email') &&
            typeof value === 'string' &&
            value.includes('@')
          ) {
            return value;
          }

          if (typeof value === 'object') {
            const result = searchForOrganizerEmail(value);
            if (result) return result;
          }
        }

        for (const [key, value] of Object.entries(data)) {
          const lowerKey = key.toLowerCase();
          if (
            lowerKey.includes('email') &&
            typeof value === 'string' &&
            value.includes('@')
          ) {
            return value;
          }
        }
      }
      return null;
    };

    const email = searchForOrganizerEmail(formStepsData);
    if (email) return email;

    return 'sebastian.stepper@mr-pixel.de';
  }

  private extractNameFromFormData(formStepsData: Record<string, any>): string {
    let firstName = '';
    let lastName = '';
    let fullName = '';

    const searchForNames = (data: any): void => {
      if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
          const lowerKey = key.toLowerCase();

          if (typeof value === 'string' && value.trim()) {
            if (
              lowerKey.includes('fullname') ||
              lowerKey.includes('full_name') ||
              lowerKey === 'name'
            ) {
              fullName = value.trim();
            } else if (
              lowerKey.includes('firstname') ||
              lowerKey.includes('first_name')
            ) {
              firstName = value.trim();
            } else if (
              lowerKey.includes('lastname') ||
              lowerKey.includes('last_name')
            ) {
              lastName = value.trim();
            }
          }

          if (typeof value === 'object') {
            searchForNames(value);
          }
        }
      }
    };

    searchForNames(formStepsData);

    if (fullName) return fullName;
    if (firstName || lastName) return `${firstName} ${lastName}`.trim();
    return 'Unknown';
  }

  private generateAppointmentTitle(
    formStepsData: Record<string, any>,
    calendar: Calendar,
  ): string {
    const name = this.extractNameFromFormData(formStepsData);
    return `${calendar.name} - ${name}`;
  }

  private generateAppointmentDescription(
    formStepsData: Record<string, any>,
  ): string {
    let description = 'Appointment Details:\n\n';

    const generateDescription = (data: any, prefix = ''): void => {
      if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
          if (value === null || value === undefined || value === '') continue;

          const label = key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (str) => str.toUpperCase())
            .trim();

          if (typeof value === 'object') {
            if (Array.isArray(value)) {
              const items = value.map((item) =>
                typeof item === 'string' ||
                typeof item === 'number' ||
                typeof item === 'boolean'
                  ? String(item)
                  : JSON.stringify(item, null, 2),
              );
              description += `${prefix}${label}: ${items.join(', ')}\n`;
            } else {
              description += `${prefix}${label}:\n`;
              generateDescription(value, prefix + '  ');
            }
          } else {
            description += `${prefix}${label}\n`;
          }
        }
      }
    };

    generateDescription(formStepsData);
    return description || 'No additional details provided.';
  }

  private extractLocationFromFormData(formStepsData: any): string | undefined {
    if (!formStepsData || typeof formStepsData !== 'object') {
      return undefined;
    }

    const searchInData = (data: any): string | undefined => {
      if (Array.isArray(data)) {
        for (const item of data) {
          const result = searchInData(item);
          if (result) return result;
        }
      } else if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
          const lowerKey = key.toLowerCase();

          if (
            lowerKey.includes('location') ||
            lowerKey.includes('address') ||
            lowerKey.includes('venue') ||
            lowerKey.includes('place')
          ) {
            if (typeof value === 'string' && value.trim()) {
              return value.trim();
            }
          }

          if (typeof value === 'object') {
            const result = searchInData(value);
            if (result) return result;
          }
        }
      }
      return undefined;
    };

    return searchInData(formStepsData);
  }

  private async checkExternalConflicts(
    calendarId: string,
    startJS: Date,
    endJS: Date,
  ): Promise<void> {
    try {
      const pluginConfigs =
        await this.calendarPluginConfigService.findByCalendar(calendarId);
      const conflictCheckConfigs = pluginConfigs.filter(
        (config) =>
          config.enabled &&
          config.conflictResolution === ConflictResolution.ERROR,
      );

      if (conflictCheckConfigs.length === 0) {
        return;
      }

      for (const config of conflictCheckConfigs) {
        try {
          const calendar = await this.calendarRepo.findOne({
            where: { id: calendarId },
            relations: ['organization'],
          });

          if (!calendar?.organization?.id) {
            continue;
          }

          const fetchResults = await this.pluginManager.fetchAppointments(
            calendar.organization.id,
            startJS,
            endJS,
            config.pluginName,
          );

          const pluginResult = fetchResults.find(
            (result) => result.pluginName === config.pluginName,
          );

          const externalAppointments = pluginResult?.appointments || [];

          const hasConflict = externalAppointments.some((extApp) => {
            const extStart = new Date(extApp.startTime);
            const extEnd = new Date(extApp.endTime);
            return !(endJS <= extStart || startJS >= extEnd);
          });

          if (hasConflict) {
            throw new BadRequestException(
              `Appointment conflicts with external calendar (${config.pluginName}). Please choose a different time slot.`,
            );
          }
        } catch (error) {
          if (error instanceof BadRequestException) {
            throw error;
          }
          this.logger.warn(
            `Failed to check conflicts with plugin ${config.pluginName}: ${error.message}`,
          );
        }
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error during external conflict check: ${error.message}`,
      );
    }
  }
}
