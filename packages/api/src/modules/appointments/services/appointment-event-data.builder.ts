import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CalendarMembersService } from '../../calendars/calendar-members.service';
import { resolveSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import { PluginEventType } from '../../plugins/constants/plugin.constants';
import type {
  AppointmentEventData,
  AppointmentGroupEventData,
  AppointmentGroupParticipant,
} from '../../plugins/infrastructure/interfaces/event-handler.interface';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import type { Appointment } from '../entities/appointment.entity';
import { AppointmentCancellationToken } from '../entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from '../entities/appointment-confirmation-token.entity';
import type { AppointmentOutboxPayload } from '../entities/appointment-outbox.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { orderedGroupMembers, resolveGroupTitle } from '../utils/group-members';
import { AppointmentUrlsService } from './appointment-urls.service';

export const APPOINTMENT_EVENT_RELATIONS = [
  'calendar',
  'calendar.organization',
  'formSubmission',
  'formSubmission.calendarForm',
  'formSubmission.calendarForm.form',
  'bookingInstance',
  'group',
  'group.groupBookingLink',
  'group.appointments',
  'group.appointments.calendar',
];

export interface ActiveAppointmentTokens {
  confirmationToken?: string;
  cancellationToken?: string;
}

@Injectable()
export class AppointmentEventDataBuilder {
  constructor(
    @InjectRepository(AppointmentConfirmationToken)
    private readonly confirmationTokenRepository: Repository<AppointmentConfirmationToken>,
    @InjectRepository(AppointmentCancellationToken)
    private readonly cancellationTokenRepository: Repository<AppointmentCancellationToken>,
    private readonly urls: AppointmentUrlsService,
    private readonly calendarMembersService: CalendarMembersService,
    private readonly pluginInvoker: PluginInvokerService,
  ) {}

  async findActiveTokens(appointment: Appointment): Promise<ActiveAppointmentTokens> {
    const policy = resolveSchedulingPolicy(
      appointment.calendar,
      appointment.formSubmission?.calendarForm ?? null,
    );

    const [confirmation, cancellation] = await Promise.all([
      this.confirmationTokenRepository.findOne({
        where: { appointment: { id: appointment.id }, isUsed: false },
      }),
      policy.allowCancellation
        ? this.cancellationTokenRepository.findOne({
            where: { appointment: { id: appointment.id }, isUsed: false },
          })
        : Promise.resolve(null),
    ]);

    return {
      confirmationToken: confirmation?.token,
      cancellationToken: cancellation?.token,
    };
  }

  async build(
    appointment: Appointment,
    eventType: PluginEventType,
    payload: Pick<AppointmentOutboxPayload, 'reason'>,
  ): Promise<AppointmentEventData> {
    const { calendar } = appointment;
    const submission = appointment.formSubmission;
    const calendarForm = submission?.calendarForm;
    const tokens =
      eventType === PluginEventType.APPOINTMENT_CANCELLED
        ? {}
        : await this.findActiveTokens(appointment);

    const confirmationToken =
      eventType === PluginEventType.APPOINTMENT_CREATED ? tokens.confirmationToken : undefined;

    return {
      appointment,
      calendar,
      reason: payload.reason,
      formSubmission: submission
        ? {
            id: submission.id,
            data: submission.data,
            extractedFields: submission.extractedFields,
            metadata: submission.metadata,
          }
        : undefined,
      calendarForm: calendarForm
        ? {
            id: calendarForm.id,
            name: calendarForm.form?.name || calendarForm.slug,
            slotDuration: Math.round(
              (appointment.end.getTime() - appointment.start.getTime()) / 60_000,
            ),
          }
        : undefined,
      organization: {
        id: calendar.organization.id,
        name: calendar.organization.name,
      },
      urls: {
        confirmationUrl: confirmationToken
          ? this.urls.confirmationUrl(appointment, confirmationToken)
          : undefined,
        cancellationUrl: tokens.cancellationToken
          ? this.urls.cancellationUrl(appointment, tokens.cancellationToken)
          : undefined,
        dashboardUrl: this.urls.dashboardCalendarUrl(calendar),
      },
      group: await this.buildGroup(appointment),
    };
  }

  private async buildGroup(
    appointment: Appointment,
  ): Promise<AppointmentGroupEventData | undefined> {
    const group = appointment.group;
    if (!group || !appointment.groupRole) {
      return undefined;
    }

    const members = orderedGroupMembers(appointment);
    const host = members.find((member) => member.groupRole === AppointmentGroupRole.HOST);
    const hostCalendarId = host?.calendar?.id ?? appointment.calendar.id;
    const isHost = appointment.groupRole === AppointmentGroupRole.HOST;
    const organizationId = appointment.calendar.organization.id;

    const participantMembers = members.filter(
      (member) => member.groupRole === AppointmentGroupRole.PARTICIPANT,
    );

    const participants = isHost
      ? await this.resolveParticipants(organizationId, hostCalendarId, participantMembers)
      : participantMembers.map((member) => this.toParticipant(member, []));

    return {
      id: group.id,
      role: appointment.groupRole,
      title: resolveGroupTitle(appointment) ?? appointment.calendar.name,
      hostCalendarId,
      hostSyncConnected: group.hostSyncConnected,
      memberNames: members
        .map((member) => member.calendar?.name)
        .filter((name): name is string => Boolean(name)),
      participants,
    };
  }

  private async resolveParticipants(
    organizationId: string,
    hostCalendarId: string,
    members: Appointment[],
  ): Promise<AppointmentGroupParticipant[]> {
    const hostEmails = await this.pluginInvoker.resolveCalendarAccountEmails(
      organizationId,
      hostCalendarId,
    );
    const seen = new Set(hostEmails.map((email) => email.trim().toLowerCase()));

    const participants: AppointmentGroupParticipant[] = [];
    for (const member of members) {
      const candidates = await this.resolveCalendarEmails(organizationId, member.calendar.id);
      const emails: string[] = [];
      for (const candidate of candidates) {
        const email = candidate.trim();
        const key = email.toLowerCase();
        if (!email || seen.has(key)) {
          continue;
        }
        seen.add(key);
        emails.push(email);
      }
      participants.push(this.toParticipant(member, emails));
    }
    return participants;
  }

  private async resolveCalendarEmails(
    organizationId: string,
    calendarId: string,
  ): Promise<string[]> {
    const accountEmails = await this.pluginInvoker.resolveCalendarAccountEmails(
      organizationId,
      calendarId,
    );
    if (accountEmails.length > 0) {
      return accountEmails;
    }
    const owners = await this.calendarMembersService.getCalendarOwners(calendarId);
    return owners.map((owner) => owner.email).filter((email): email is string => Boolean(email));
  }

  private toParticipant(member: Appointment, emails: string[]): AppointmentGroupParticipant {
    return {
      appointmentId: member.id,
      calendarId: member.calendar.id,
      name: member.calendar.name,
      emails,
    };
  }
}
