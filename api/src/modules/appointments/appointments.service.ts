import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { rrulestr, RRule } from 'rrule';
import { DateTime } from 'luxon';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { PluginManager } from '@/plugins/services/plugin-manager.service';
import { AppointmentSyncDto } from '@/plugins/dto/appointment-sync.dto';
import { CalendarPluginConfigService } from '@/plugins/services/calendar-plugin-config.service';
import { ConflictResolution } from '@/plugins/interfaces/plugin.interface';
import * as crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import { FormDataUtil } from '@/common/utils/form-data.util';

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  private static readonly CONFIRMATION_TOKEN_BYTES = 32;
  private static readonly CONFIRMATION_EXPIRY_HOURS = 24;

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,

    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,

    private readonly pluginManager: PluginManager,
    private readonly calendarPluginConfigService: CalendarPluginConfigService,
    private readonly mailService: MailService,
    private readonly formDataUtil: FormDataUtil,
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

    const requiresConfirmation = calendar.confirmationRequired;
    const status = requiresConfirmation
      ? AppointmentStatus.PENDING
      : AppointmentStatus.CONFIRMED;

    let confirmationToken: string | undefined;
    let confirmationExpiresAt: Date | undefined;

    if (requiresConfirmation) {
      confirmationToken = this.generateConfirmationToken();
      confirmationExpiresAt = new Date(
        Date.now() +
          AppointmentsService.CONFIRMATION_EXPIRY_HOURS * 60 * 60 * 1000,
      );
    }

    const start = DateTime.fromISO(dto.start, { zone: 'utc' });
    const end = DateTime.fromISO(dto.end, { zone: 'utc' });

    if (!start.isValid || !end.isValid || start >= end) {
      throw new BadRequestException('Invalid appointment time range');
    }

    const startJS = start.toJSDate();
    const endJS = end.toJSDate();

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
        'Appointment time is outside available hours',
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
      throw new BadRequestException('Time slot is already booked');
    }

    await this.checkExternalConflicts(calendarId, startJS, endJS);

    const appointment = this.appointmentRepo.create({
      calendar,
      start: startJS,
      end: endJS,
      formStepsData: dto.formStepsData,
      status,
      confirmationToken,
      confirmationExpiresAt,
    });

    const savedAppointment = await this.appointmentRepo.save(appointment);

    const isConfirmed = status === AppointmentStatus.CONFIRMED;
    await this.syncAppointmentWithPlugins(
      savedAppointment,
      calendar,
      isConfirmed,
    );

    if (isConfirmed) {
      await this.sendConfirmationEmail(savedAppointment, calendar);
    } else {
      await this.sendPendingConfirmationEmail(savedAppointment, calendar);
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
    confirmed: boolean = false,
  ): Promise<void> {
    const organizationId = calendar.organization?.id;
    if (!organizationId) {
      this.logger.warn('No organization found, skipping plugin sync');
      return;
    }

    const formStepsData = appointment.formStepsData || {};
    const appointmentSyncDto: AppointmentSyncDto = {
      id: appointment.id,
      title: this.formDataUtil.generateAppointmentTitle(
        formStepsData,
        calendar.name,
      ),
      description:
        this.formDataUtil.generateAppointmentDescription(formStepsData),
      startTime: appointment.start,
      endTime: appointment.end,
      organizerEmail: this.formDataUtil.extractOrganizerEmail(formStepsData),
      organizationId,
      attendees: this.formDataUtil.extractAttendees(formStepsData),
      confirmed,
      location: this.formDataUtil.extractLocation(formStepsData),
      showAs: confirmed ? 'busy' : 'tentative',
      formStepsData,
      metadata: {
        calendarId: calendar.id,
        calendarName: calendar.name,
      },
    };

    try {
      const syncResults = await this.pluginManager.createAppointment(
        organizationId,
        appointmentSyncDto,
        calendar.id,
      );

      syncResults.forEach((result) => {
        if (!result.success) {
          this.logger.error(
            `Plugin sync failed for ${appointment.id}: ${result.errors?.join(', ')}`,
          );
        }
      });
    } catch (error) {
      this.logger.error(
        `Plugin sync error for ${appointment.id}: ${error.message}`,
      );
    }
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
          config.settings.conflictResolution === ConflictResolution.ERROR,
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
            calendar.id,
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
            this.logger.warn(
              `Appointment conflicts with external calendar (${config.pluginName}). Please choose a different time slot.`,
            );
          }
        } catch (error) {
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

  async confirmAppointment(token: string): Promise<Appointment> {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
        confirmationExpiresAt: MoreThan(new Date()),
      },
      relations: ['calendar', 'calendar.organization'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid or expired confirmation token');
    }

    appointment.status = AppointmentStatus.CONFIRMED;
    appointment.confirmationToken = undefined;
    appointment.confirmationExpiresAt = undefined;

    const savedAppointment = await this.appointmentRepo.save(appointment);

    await this.updatePluginAppointmentStatus(savedAppointment, true);
    await this.sendConfirmationEmail(savedAppointment, appointment.calendar);

    return savedAppointment;
  }

  async declineAppointment(token: string): Promise<void> {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
      },
      relations: ['calendar', 'calendar.organization'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid confirmation token');
    }

    await this.deleteFromPlugins(appointment);
    await this.appointmentRepo.remove(appointment);
    await this.sendDeclineEmail(appointment);
  }

  async getConfirmationStatus(token: string) {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
      },
      relations: ['calendar'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid confirmation token');
    }

    const isExpired =
      appointment.confirmationExpiresAt &&
      new Date() > appointment.confirmationExpiresAt;

    return {
      appointment: {
        id: appointment.id,
        start: appointment.start,
        end: appointment.end,
        calendar: {
          id: appointment.calendar.id,
          name: appointment.calendar.name,
        },
        title: this.formDataUtil.generateAppointmentTitle(
          appointment.formStepsData || {},
          appointment.calendar.name,
        ),
      },
      expired: isExpired,
    };
  }

  private async updatePluginAppointmentStatus(
    appointment: Appointment,
    confirmed: boolean,
  ): Promise<void> {
    const organizationId = appointment.calendar.organization?.id;
    if (!organizationId) return;

    const formStepsData = appointment.formStepsData || {};
    const appointmentSyncDto: AppointmentSyncDto = {
      id: appointment.id,
      title: this.formDataUtil.generateAppointmentTitle(
        formStepsData,
        appointment.calendar.name,
      ),
      description:
        this.formDataUtil.generateAppointmentDescription(formStepsData),
      startTime: appointment.start,
      endTime: appointment.end,
      organizerEmail: this.formDataUtil.extractOrganizerEmail(formStepsData),
      organizationId,
      attendees: this.formDataUtil.extractAttendees(formStepsData),
      confirmed,
      location: this.formDataUtil.extractLocation(formStepsData),
      showAs: confirmed ? 'busy' : 'tentative',
      formStepsData,
      metadata: {
        calendarId: appointment.calendar.id,
        calendarName: appointment.calendar.name,
      },
    };

    try {
      await this.pluginManager.updateAppointment(
        organizationId,
        appointment.id,
        appointmentSyncDto,
        appointment.calendar.id,
      );
    } catch (error) {
      this.logger.error(`Plugin update failed: ${error.message}`);
    }
  }

  private async deleteFromPlugins(appointment: Appointment): Promise<void> {
    const organizationId = appointment.calendar.organization?.id;
    if (!organizationId) return;

    try {
      await this.pluginManager.deleteAppointment(
        organizationId,
        appointment.id,
        appointment.calendar.id,
      );
    } catch (error) {
      this.logger.error(`Plugin deletion failed: ${error.message}`);
    }
  }

  private async sendConfirmationEmail(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<void> {
    try {
      await this.mailService.sendAppointmentConfirmation(appointment, calendar);
    } catch (error) {
      this.logger.error(`Confirmation email failed: ${error.message}`);
    }
  }

  private async sendPendingConfirmationEmail(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<void> {
    try {
      await this.mailService.sendAppointmentPendingConfirmation(
        appointment,
        calendar,
      );
    } catch (error) {
      this.logger.error(`Pending confirmation email failed: ${error.message}`);
    }
  }

  private async sendDeclineEmail(appointment: Appointment): Promise<void> {
    try {
      await this.mailService.sendAppointmentDeclined(
        appointment,
        appointment.calendar,
      );
    } catch (error) {
      this.logger.error(`Decline email failed: ${error.message}`);
    }
  }

  private generateConfirmationToken(): string {
    return crypto
      .randomBytes(AppointmentsService.CONFIRMATION_TOKEN_BYTES)
      .toString('hex');
  }
}
