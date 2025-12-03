import * as ews from 'ews-javascript-api';
import { BodyType } from 'ews-javascript-api';
import escapeHtml from 'escape-html';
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
      const messageBody = new ews.MessageBody(data.body);
      messageBody.BodyType = BodyType.HTML;
      ewsAppointment.Body = messageBody;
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
    const title = escapeHtml(appointment.title || 'Untitled');
    const location = escapeHtml(appointment.location || '');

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

    const formattedDate = dateFormatter.format(appointment.startTime);
    const formattedStartTime = timeFormatter.format(appointment.startTime);
    const formattedEndTime = timeFormatter.format(appointment.endTime);
    const timeRange = `${formattedStartTime} - ${formattedEndTime}`;

    let customerName = '';
    let customerEmail = '';
    if (appointment.attendees && appointment.attendees.length > 0) {
      customerName = escapeHtml(appointment.attendees[0].name || '');
      customerEmail = escapeHtml(appointment.attendees[0].email || '');
    } else if (appointment.firstName || appointment.lastName) {
      customerName = escapeHtml(
        `${appointment.firstName || ''} ${appointment.lastName || ''}`.trim(),
      );
    }

    const phone = escapeHtml(appointment.phone || '');
    const notes = escapeHtml(appointment.notes || '');
    const appointmentType = escapeHtml(appointment.appointmentType || '');
    const status = appointment.confirmed ? 'Confirmed' : 'Pending';

    const rows: string[] = [];
    rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray;width:120px">Appointment</td><td style="padding:8px 12px">${title}</td></tr>`);
    rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Date</td><td style="padding:8px 12px">${formattedDate}</td></tr>`);
    rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Time</td><td style="padding:8px 12px">${timeRange}</td></tr>`);
    if (location) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Location</td><td style="padding:8px 12px">${location}</td></tr>`);
    }
    if (customerName) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Customer</td><td style="padding:8px 12px">${customerName}</td></tr>`);
    }
    if (customerEmail) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Email</td><td style="padding:8px 12px">${customerEmail}</td></tr>`);
    }
    if (phone) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Phone</td><td style="padding:8px 12px">${phone}</td></tr>`);
    }
    if (appointmentType) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Type</td><td style="padding:8px 12px">${appointmentType}</td></tr>`);
    }
    if (notes) {
      rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Notes</td><td style="padding:8px 12px">${notes}</td></tr>`);
    }
    rows.push(`<tr><td style="padding:8px 12px;font-weight:bold;color:gray">Status</td><td style="padding:8px 12px">${status}</td></tr>`);

    return `<html><body><h2 style="color:navy">Appointment Details</h2><table border="1" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-color:silver">${rows.join('')}</table><p style="color:gray;font-size:small">Synced via mpXappointment</p></body></html>`;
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
