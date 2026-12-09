import { BadRequestException, Injectable } from '@nestjs/common';

import { AppointmentsService } from '../../appointments/appointments.service';
import { AppointmentStatus } from '../../appointments/enums/appointment-status.enum';
import { CalendarAvailabilityService } from '../../calendar-availability/calendar-availability.service';
import { PublicBookingSubmitDto } from '../../calendars/dto/public-booking.dto';
import { resolveSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import { FormSubmissionsService } from '../../forms/form-submissions.service';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { PublicGroupBookingSubmissionResponseDto } from '../dto/public-group-booking.dto';
import { GroupBookingLink } from '../entities/group-booking-link.entity';
import { GroupBookingLinksService } from '../group-booking-links.service';
import { GroupAvailabilityService } from './group-availability.service';

export interface GroupBookingRequestMeta {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class GroupBookingService {
  constructor(
    private readonly linksService: GroupBookingLinksService,
    private readonly groupAvailabilityService: GroupAvailabilityService,
    private readonly availabilityService: CalendarAvailabilityService,
    private readonly formSubmissionsService: FormSubmissionsService,
    private readonly appointmentsService: AppointmentsService,
    private readonly pluginInvoker: PluginInvokerService,
  ) {}

  async book(
    token: string,
    dto: PublicBookingSubmitDto,
    requestMeta: GroupBookingRequestMeta,
  ): Promise<PublicGroupBookingSubmissionResponseDto> {
    const link = await this.linksService.findActiveByToken(token);
    const { start, end } = this.validateSlot(link, dto.data);

    const hostCalendarForm = link.hostCalendarForm;
    const hostCalendar = hostCalendarForm.calendar;
    const organizationId = hostCalendar.organization.id;

    const metadata = {
      ...dto.metadata,
      ip: requestMeta.ip,
      userAgent: requestMeta.userAgent,
      groupBookingLinkId: link.id,
    };

    const submission = await this.formSubmissionsService.create(hostCalendarForm.id, {
      data: dto.data,
      metadata,
    });

    const hostSyncConnected = await this.pluginInvoker.hasConnectedCalendarSync(
      organizationId,
      hostCalendar.id,
    );

    const bookingInstanceId =
      typeof metadata.bookingInstanceId === 'string' && metadata.bookingInstanceId
        ? metadata.bookingInstanceId
        : undefined;

    const result = await this.appointmentsService.createGroupFromSubmission({
      groupBookingLinkId: link.id,
      host: {
        calendar: hostCalendar,
        policy: resolveSchedulingPolicy(hostCalendar, hostCalendarForm),
      },
      participants: link.participants.map((participant) => ({
        calendar: participant.calendar,
        policy: resolveSchedulingPolicy(participant.calendar, null),
      })),
      confirmationRequired: hostCalendarForm.confirmationRequired,
      submission,
      start,
      end,
      hostSyncConnected,
      bookingInstanceId,
    });

    return {
      submissionId: submission.id,
      appointmentId: result.appointment.id,
      groupId: result.groupId,
      status:
        result.appointment.status === AppointmentStatus.CONFIRMED
          ? AppointmentStatus.CONFIRMED
          : AppointmentStatus.PENDING,
      message: result.message,
      confirmationToken: result.confirmationToken,
      cancellationToken: result.cancellationToken,
    };
  }

  private validateSlot(
    link: GroupBookingLink,
    data: Record<string, unknown>,
  ): { start: Date; end: Date } {
    const extracted = this.formSubmissionsService.extractReservedFields(data);
    this.formSubmissionsService.validateRequiredFields(extracted);

    const start = new Date(extracted.startTime as string);
    const end = new Date(extracted.endTime as string);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new BadRequestException('Invalid appointment time range');
    }

    const timezone = link.hostCalendarForm.calendar.timezone;
    if (this.availabilityService.isMultiDaySpan(start, end, timezone)) {
      throw new BadRequestException('Group bookings must start and end on the same day');
    }

    const durationMinutes = (end.getTime() - start.getTime()) / 60_000;
    const allowed = this.groupAvailabilityService.allowedDurations(link);
    if (!allowed.includes(durationMinutes)) {
      throw new BadRequestException(`Appointment duration must be one of: ${allowed.join(', ')}`);
    }

    return { start, end };
  }
}
