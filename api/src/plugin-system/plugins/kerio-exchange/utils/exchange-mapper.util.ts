import * as ews from 'ews-javascript-api';
import { ExchangeAppointmentData } from '../types/exchange.types';

export class ExchangeMapper {
  static mapFromEwsAppointment(
    ewsAppointment: ews.Appointment,
  ): ExchangeAppointmentData {
    return {
      id: ewsAppointment.Id?.UniqueId || '',
      subject: ewsAppointment.Subject || 'No Subject',
      start: ewsAppointment.Start
        ? new Date(ewsAppointment.Start.ToString())
        : new Date(),
      end: ewsAppointment.End
        ? new Date(ewsAppointment.End.ToString())
        : new Date(),
      location: ewsAppointment.Location || '',
      showAs: this.mapFromFreeBusyStatus(ewsAppointment.LegacyFreeBusyStatus),
      sensitivity: this.mapFromSensitivity(ewsAppointment.Sensitivity),
      attendees: this.extractAttendees(ewsAppointment),
    };
  }

  static mapToEwsAppointment(data: {
    title: string;
    startTime: Date;
    endTime: Date;
    location?: string;
    confirmed?: boolean;
    showAs?: 'free' | 'busy' | 'tentative' | 'out-of-office';
  }): ExchangeAppointmentData {
    let showAs: 'free' | 'busy' | 'tentative' | 'out-of-office';

    if (data.showAs) {
      showAs = data.showAs;
    } else if (data.confirmed === false) {
      showAs = 'tentative';
    } else {
      showAs = 'busy';
    }

    return {
      subject: data.title || '',
      body: '',
      start: data.startTime,
      end: data.endTime,
      location: data.location || '',
      showAs,
      attendees: [],
    };
  }

  static applyToEwsAppointment(
    ewsAppointment: ews.Appointment,
    data: ExchangeAppointmentData,
  ): void {
    ewsAppointment.Subject = data.subject;
    if (data.body) {
      ewsAppointment.Body = new ews.MessageBody(data.body);
    }
    ewsAppointment.Start = ews.DateTime.Parse(data.start.toISOString());
    ewsAppointment.End = ews.DateTime.Parse(data.end.toISOString());
    ewsAppointment.Location = data.location || '';
    ewsAppointment.LegacyFreeBusyStatus = this.mapToFreeBusyStatus(data.showAs);
  }

  static generateAppointmentBody(appointment: {
    title: string;
    startTime: Date;
    endTime: Date;
    location?: string;
    organizationId?: string;
    confirmed?: boolean;
    attendees?: Array<{ email: string; name: string; type?: string }>;
    phone?: string;
    notes?: string;
    appointmentType?: string;
    firstName?: string;
    lastName?: string;
    [key: string]: any;
  }): string {
    const title = appointment.title || 'Untitled';
    const dateFormatter = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const date = dateFormatter.format(appointment.startTime);
    const time = `${timeFormatter.format(appointment.startTime)} - ${timeFormatter.format(appointment.endTime)}`;

    let customerName = '';
    let customerEmail = '';
    if (appointment.attendees && appointment.attendees.length > 0) {
      customerName = appointment.attendees[0].name || '';
      customerEmail = appointment.attendees[0].email || '';
    } else if (appointment.firstName || appointment.lastName) {
      customerName =
        `${appointment.firstName || ''} ${appointment.lastName || ''}`.trim();
    }

    const lines: string[] = [];
    lines.push(`Title: ${title}`);
    lines.push(`Date: ${date}`);
    lines.push(`Time: ${time}`);
    if (appointment.location) lines.push(`Location: ${appointment.location}`);
    if (customerName) lines.push(`Customer: ${customerName}`);
    if (customerEmail) lines.push(`Email: ${customerEmail}`);
    if (appointment.phone) lines.push(`Phone: ${appointment.phone}`);
    if (appointment.appointmentType)
      lines.push(`Type: ${appointment.appointmentType}`);
    lines.push(`Status: ${appointment.confirmed ? 'Confirmed' : 'Pending'}`);
    if (appointment.notes) lines.push(`Notes: ${appointment.notes}`);
    lines.push('');
    lines.push('Synced via mpXappointment');

    return lines.join('\r\n');
  }

  private static mapToFreeBusyStatus(
    showAs: 'free' | 'busy' | 'tentative' | 'out-of-office',
  ): ews.LegacyFreeBusyStatus {
    switch (showAs) {
      case 'free':
        return ews.LegacyFreeBusyStatus.Free;
      case 'tentative':
        return ews.LegacyFreeBusyStatus.Tentative;
      case 'out-of-office':
        return ews.LegacyFreeBusyStatus.OOF;
      default:
        return ews.LegacyFreeBusyStatus.Busy;
    }
  }

  private static mapFromFreeBusyStatus(
    status: ews.LegacyFreeBusyStatus,
  ): 'free' | 'busy' | 'tentative' | 'out-of-office' {
    switch (status) {
      case ews.LegacyFreeBusyStatus.Free:
        return 'free';
      case ews.LegacyFreeBusyStatus.Tentative:
        return 'tentative';
      case ews.LegacyFreeBusyStatus.OOF:
        return 'out-of-office';
      default:
        return 'busy';
    }
  }

  private static mapFromSensitivity(
    sensitivity: ews.Sensitivity,
  ): 'normal' | 'personal' | 'private' | 'confidential' {
    switch (sensitivity) {
      case ews.Sensitivity.Personal:
        return 'personal';
      case ews.Sensitivity.Private:
        return 'private';
      case ews.Sensitivity.Confidential:
        return 'confidential';
      default:
        return 'normal';
    }
  }

  private static extractAttendees(
    ewsAppointment: ews.Appointment,
  ): ExchangeAppointmentData['attendees'] {
    const attendees: ExchangeAppointmentData['attendees'] = [];

    if (
      ewsAppointment.RequiredAttendees &&
      ewsAppointment.RequiredAttendees.Count > 0
    ) {
      for (let i = 0; i < ewsAppointment.RequiredAttendees.Count; i++) {
        const attendee = (ewsAppointment.RequiredAttendees as any)[i];
        if (attendee && attendee.Address) {
          attendees?.push({
            email: attendee.Address,
            name: attendee.Name || undefined,
            type: 'required',
          });
        }
      }
    }

    if (
      ewsAppointment.OptionalAttendees &&
      ewsAppointment.OptionalAttendees.Count > 0
    ) {
      for (let i = 0; i < ewsAppointment.OptionalAttendees.Count; i++) {
        const attendee = (ewsAppointment.OptionalAttendees as any)[i];
        if (attendee && attendee.Address) {
          attendees?.push({
            email: attendee.Address,
            name: attendee.Name || undefined,
            type: 'optional',
          });
        }
      }
    }

    return attendees;
  }
}
