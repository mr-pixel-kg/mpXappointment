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

    const tableRows: string[] = [];

    tableRows.push(this.buildTableRow('Appointment', title));
    tableRows.push(this.buildTableRow('Date', formattedDate));
    tableRows.push(this.buildTableRow('Time', timeRange));
    if (location) {
      tableRows.push(this.buildTableRow('Location', location));
    }

    if (customerName || customerEmail || phone) {
      tableRows.push(this.buildSectionDivider());
      if (customerName) {
        tableRows.push(this.buildTableRow('Customer', customerName));
      }
      if (customerEmail) {
        tableRows.push(this.buildTableRow('Email', customerEmail));
      }
      if (phone) {
        tableRows.push(this.buildTableRow('Phone', phone));
      }
    }

    if (appointmentType || notes) {
      tableRows.push(this.buildSectionDivider());
      if (appointmentType) {
        tableRows.push(this.buildTableRow('Type', appointmentType));
      }
      if (notes) {
        tableRows.push(this.buildTableRow('Notes', notes));
      }
    }

    tableRows.push(this.buildSectionDivider());
    tableRows.push(this.buildTableRow('Status', status));

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f5f5f5;
      margin: 0;
      padding: 20px;
      color: #333;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #007BFF 0%, #0056b3 100%);
      color: white;
      padding: 20px 24px;
    }
    .header h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
    }
    .content {
      padding: 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    table tr {
      border-bottom: 1px solid #eee;
    }
    table tr:last-child {
      border-bottom: none;
    }
    table tr.divider td {
      padding: 0;
      height: 8px;
      background: #f8f9fa;
    }
    table td {
      padding: 14px 24px;
      vertical-align: top;
    }
    table td.label {
      width: 120px;
      font-weight: 600;
      color: #666;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    table td.value {
      color: #333;
      font-size: 15px;
    }
    .footer {
      background: #f8f9fa;
      padding: 16px 24px;
      text-align: center;
      font-size: 12px;
      color: #888;
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Appointment Details</h2>
    </div>
    <div class="content">
      <table>
        ${tableRows.join('\n        ')}
      </table>
    </div>
    <div class="footer">
      Synced via mpXappointment
    </div>
  </div>
</body>
</html>`;
  }

  private static buildTableRow(label: string, value: string): string {
    return `<tr><td class="label">${escapeHtml(label)}</td><td class="value">${value}</td></tr>`;
  }

  private static buildSectionDivider(): string {
    return '<tr class="divider"><td colspan="2"></td></tr>';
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
