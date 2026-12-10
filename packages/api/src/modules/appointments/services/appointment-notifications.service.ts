import { Injectable, Logger } from '@nestjs/common';

import { CalendarMembersService } from '../../calendars/calendar-members.service';
import type { AppointmentEmailData, AttendeeEmailData } from '../../mail/interfaces/mail.interface';
import { MailService } from '../../mail/mail.service';
import type { IcsEventStatus } from '../../mail/utils/ics.util';
import { generateIcsAttachment } from '../../mail/utils/ics.util';
import { PluginEventType } from '../../plugins/constants/plugin.constants';
import { MeetingLinkService } from '../../plugins/infrastructure/services/meeting-link.service';
import type { Calendar } from '../../calendars/entities/calendar.entity';
import type { Appointment } from '../entities/appointment.entity';
import type { AppointmentOutboxPayload } from '../entities/appointment-outbox.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import { resolveAppointmentAllDay } from '../utils/all-day-interval';
import { orderedGroupMembers, resolveGroupTitle } from '../utils/group-members';
import { AppointmentEventDataBuilder } from './appointment-event-data.builder';
import { AppointmentUrlsService } from './appointment-urls.service';

type OwnerNotificationKind = 'created' | 'confirmed' | 'cancelled';

interface EmailContext {
  attendee: AttendeeEmailData;
  appointment: AppointmentEmailData;
  ics: ReturnType<typeof generateIcsAttachment>;
  templateContext?: { organizationId: string; formId?: string };
}

@Injectable()
export class AppointmentNotificationsService {
  private readonly logger = new Logger(AppointmentNotificationsService.name);

  constructor(
    private readonly mailService: MailService,
    private readonly calendarMembersService: CalendarMembersService,
    private readonly meetingLinkService: MeetingLinkService,
    private readonly eventDataBuilder: AppointmentEventDataBuilder,
    private readonly urls: AppointmentUrlsService,
  ) {}

  async notify(
    eventType: PluginEventType,
    appointment: Appointment,
    payload: AppointmentOutboxPayload,
  ): Promise<void> {
    switch (eventType) {
      case PluginEventType.APPOINTMENT_CREATED:
        return this.sendCreated(appointment, payload.appointmentStatus);
      case PluginEventType.APPOINTMENT_CONFIRMED:
        return this.sendConfirmed(appointment);
      case PluginEventType.APPOINTMENT_CANCELLED:
        return this.sendCancelled(appointment, payload.cancelledBy ?? 'admin', payload.reason);
      default:
        return;
    }
  }

  async sendCreated(appointment: Appointment, status: AppointmentStatus): Promise<void> {
    const pending = status === AppointmentStatus.PENDING;
    const tokens = await this.eventDataBuilder.findActiveTokens(appointment);
    const onlineMeetingUrl = pending
      ? undefined
      : ((await this.meetingLinkService.getOnlineMeetingUrl(appointment.id)) ?? undefined);

    const context = this.buildContext(appointment, {
      status: pending ? 'pending' : 'confirmed',
      icsStatus: pending ? 'tentative' : 'confirmed',
      sequence: 0,
      onlineMeetingUrl,
    });

    if (context.attendee.email) {
      await this.safely('appointment created email to attendee', () =>
        this.mailService.sendAppointmentCreatedEmail(
          context.attendee,
          context.appointment,
          pending && tokens.confirmationToken
            ? this.urls.confirmationUrl(appointment, tokens.confirmationToken)
            : undefined,
          tokens.cancellationToken
            ? this.urls.cancellationUrl(appointment, tokens.cancellationToken)
            : undefined,
          context.ics,
          context.templateContext,
        ),
      );
    }

    await this.notifyOwners(appointment, context, 'created');
  }

  async sendConfirmed(appointment: Appointment): Promise<void> {
    const tokens = await this.eventDataBuilder.findActiveTokens(appointment);
    const onlineMeetingUrl =
      (await this.meetingLinkService.getOnlineMeetingUrl(appointment.id)) ?? undefined;

    const context = this.buildContext(appointment, {
      status: 'confirmed',
      icsStatus: 'confirmed',
      sequence: 1,
      onlineMeetingUrl,
    });

    if (context.attendee.email) {
      await this.safely('appointment confirmed email to attendee', () =>
        this.mailService.sendAppointmentConfirmedEmail(
          context.attendee,
          context.appointment,
          tokens.cancellationToken
            ? this.urls.cancellationUrl(appointment, tokens.cancellationToken)
            : undefined,
          context.ics,
          context.templateContext,
        ),
      );
    }

    await this.notifyOwners(appointment, context, 'confirmed');
  }

  async sendCancelled(
    appointment: Appointment,
    cancelledBy: 'attendee' | 'admin',
    reason?: string,
  ): Promise<void> {
    const context = this.buildContext(appointment, {
      status: 'cancelled',
      icsStatus: 'cancelled',
      sequence: 2,
    });

    if (context.attendee.email) {
      await this.safely('appointment cancelled email to attendee', () =>
        this.mailService.sendAppointmentCancelledEmail(
          context.attendee,
          context.appointment,
          reason,
          context.ics,
          context.templateContext,
        ),
      );
    }

    await this.notifyOwners(appointment, context, 'cancelled', cancelledBy, reason);
  }

  private buildContext(
    appointment: Appointment,
    options: {
      status: AppointmentEmailData['status'];
      icsStatus: IcsEventStatus;
      sequence: number;
      onlineMeetingUrl?: string;
    },
  ): EmailContext {
    const info = appointment.attendeeInfo;
    const calendarName = resolveGroupTitle(appointment) || appointment.calendar?.name || 'Calendar';
    const timezone = appointment.calendar?.timezone || 'UTC';
    const allDay = resolveAppointmentAllDay(appointment);

    const attendee: AttendeeEmailData = {
      firstName: info?.firstName,
      lastName: info?.lastName,
      email: info?.email || '',
      phone: info?.phone,
      company: info?.company,
    };

    const ics = generateIcsAttachment({
      uid: appointment.id,
      start: appointment.start,
      end: appointment.end,
      allDay,
      summary: calendarName,
      timezone,
      status: options.icsStatus,
      attendee: info?.email
        ? {
            name: [info.firstName, info.lastName].filter(Boolean).join(' ') || info.email,
            email: info.email,
          }
        : undefined,
      sequence: options.sequence,
      url: options.onlineMeetingUrl,
      location: options.onlineMeetingUrl ? 'Online Meeting' : undefined,
    });

    return {
      attendee,
      appointment: {
        appointmentId: appointment.id,
        calendarName,
        start: appointment.start,
        end: appointment.end,
        allDay,
        timezone,
        status: options.status,
        onlineMeetingUrl: options.onlineMeetingUrl,
      },
      ics,
      templateContext: this.urls.templateContext(appointment),
    };
  }

  private async notifyOwners(
    appointment: Appointment,
    context: EmailContext,
    kind: OwnerNotificationKind,
    cancelledBy?: 'attendee' | 'admin',
    reason?: string,
  ): Promise<void> {
    const calendars = this.ownerCalendars(appointment);
    const notified = new Set<string>();

    for (const { calendar, withIcs } of calendars) {
      await this.safely('calendar owner lookup', async () => {
        const owners = await this.calendarMembersService.getCalendarOwners(calendar.id);
        const dashboardUrl = this.urls.dashboardCalendarUrl({
          slug: calendar.slug,
          organization: calendar.organization ?? appointment.calendar.organization,
        });

        for (const owner of owners) {
          const key = owner.email.toLowerCase();
          if (notified.has(key)) continue;
          notified.add(key);

          await this.safely(`appointment ${kind} notification to owner ${owner.email}`, () =>
            this.mailService.sendAppointmentOwnerNotification(
              owner,
              context.attendee,
              context.appointment,
              kind,
              dashboardUrl,
              cancelledBy,
              reason,
              withIcs ? context.ics : undefined,
              context.templateContext,
            ),
          );
        }
      });
    }
  }

  private ownerCalendars(appointment: Appointment): { calendar: Calendar; withIcs: boolean }[] {
    const members = orderedGroupMembers(appointment);
    if (members.length === 0) {
      return appointment.calendar?.id ? [{ calendar: appointment.calendar, withIcs: true }] : [];
    }

    const skipParticipantIcs = appointment.group?.hostSyncConnected === true;
    return members
      .filter((member) => member.calendar?.id)
      .map((member) => ({
        calendar: member.calendar,
        withIcs: !(skipParticipantIcs && member.groupRole === AppointmentGroupRole.PARTICIPANT),
      }));
  }

  private async safely(label: string, fn: () => Promise<unknown>): Promise<void> {
    try {
      await fn();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Failed to send ${label}: ${message}`);
    }
  }
}
