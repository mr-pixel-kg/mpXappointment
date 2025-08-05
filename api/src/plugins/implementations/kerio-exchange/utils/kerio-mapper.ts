import * as ews from 'ews-javascript-api';
import { BodyType } from 'ews-javascript-api';
import escapeHtml from 'escape-html';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import {
  AppointmentSyncDto,
  AttendeeDto,
} from '../../../dto/appointment-sync.dto';
import {
  EwsAppointmentData,
  KerioAppointmentToken,
} from '../types/kerio.types';
import { KERIO_CONSTANTS } from '../constants/kerio.constants';

export class KerioMapper {
  static mapFromEwsAppointment(
    ewsAppointment: ews.Appointment,
    organizationId: string,
  ): AppointmentSyncDto {
    return {
      id: ewsAppointment.Id?.UniqueId || '',
      externalId: ewsAppointment.Id?.UniqueId,
      title: ewsAppointment.Subject || 'No Subject',
      description: ewsAppointment.Body?.Text || '',
      startTime: ewsAppointment.Start
        ? new Date(ewsAppointment.Start.ToString())
        : new Date(),
      endTime: ewsAppointment.End
        ? new Date(ewsAppointment.End.ToString())
        : new Date(),
      location: ewsAppointment.Location || '',
      organizationId,
      showAs: this.mapFromFreeBusyStatus(ewsAppointment.LegacyFreeBusyStatus),
      attendees: this.mapAttendees(ewsAppointment),
      organizerEmail: ewsAppointment.Organizer?.Address || '',
    };
  }

  static generateAppointmentBody(
    appointment: AppointmentSyncDto,
    token: KerioAppointmentToken,
  ): string {
    const title = escapeHtml(appointment.title || 'Untitled');
    const start =
      appointment.startTime instanceof Date
        ? appointment.startTime.toISOString()
        : appointment.startTime
          ? new Date(appointment.startTime).toISOString()
          : 'Unknown';
    const end =
      appointment.endTime instanceof Date
        ? appointment.endTime.toISOString()
        : appointment.endTime
          ? new Date(appointment.endTime).toISOString()
          : 'Unknown';
    const location = escapeHtml(
      appointment.location || 'No location specified',
    );
    const description = appointment.description
      ? `<p><strong>Description:</strong><br>${escapeHtml(appointment.description)}</p>`
      : '';
    const tokenHash = escapeHtml(token.hash);
    const organizationId = escapeHtml(appointment.organizationId || '');

    const formDataSection = this.generateFormDataSection(
      appointment.formStepsData,
    );

    return `
      <html lang="en">
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f9f9f9;
            margin: 0;
            padding: 20px;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: auto;
            background: #fff;
            padding: 24px;
            border-radius: 8px;
            box-shadow: 0 0 8px rgba(0, 0, 0, 0.08);
          }
          h3 {
            color: #007BFF;
            margin-top: 0;
          }
          h4 {
            color: #0066CC;
            margin-top: 20px;
            margin-bottom: 12px;
            border-bottom: 1px solid #ddd;
            padding-bottom: 4px;
          }
          p {
            margin: 8px 0;
          }
          .form-section {
            margin-top: 20px;
            padding: 16px;
            background-color: #f8f9fa;
            border-radius: 6px;
            border-left: 4px solid #007BFF;
          }
          .form-step {
            margin-bottom: 16px;
          }
          .form-field {
            margin: 6px 0;
            padding-left: 12px;
          }
          .footer {
            margin-top: 24px;
            font-size: 13px;
            color: #888;
            border-top: 1px solid #eee;
            padding-top: 12px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h3>Appointment Details</h3>
          <p><strong>Title:</strong> ${title}</p>
          <p><strong>Start:</strong> ${start}</p>
          <p><strong>End:</strong> ${end}</p>
          <p><strong>Location:</strong> ${location}</p>
          ${description}
          ${formDataSection}
          <div class="footer">
            <p>${KERIO_CONSTANTS.SYNC_TOKEN_PREFIX} ${tokenHash}</p>
            <p>Organization ID: ${organizationId}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static extractSyncTokenFromBody(bodyText: string): string | null {
    if (!bodyText) return null;
    const tokenHashRegex = new RegExp(
      `${KERIO_CONSTANTS.SYNC_TOKEN_PREFIX}\\s*([\\da-fA-F]{64})`,
    );
    const match = bodyText.match(tokenHashRegex);
    return match ? match[1] : null;
  }

  static generateFormDataSection(formStepsData?: Record<string, any>): string {
    if (!formStepsData || Object.keys(formStepsData).length === 0) {
      return '';
    }

    let formHtml = '<div class="form-section"><h4>Additional Information</h4>';

    for (const [stepName, stepData] of Object.entries(formStepsData)) {
      if (!stepData || typeof stepData !== 'object') continue;

      const stepTitle = this.formatStepName(stepName);
      formHtml += `<div class="form-step"><strong>${escapeHtml(stepTitle)}:</strong>`;

      for (const [fieldName, fieldValue] of Object.entries(stepData)) {
        if (
          fieldValue === null ||
          fieldValue === undefined ||
          fieldValue === ''
        )
          continue;

        const fieldLabel = this.formatFieldName(fieldName);
        const displayValue = this.formatFieldValue(fieldValue);

        formHtml += `<div class="form-field"><em>${escapeHtml(fieldLabel)}:</em> ${escapeHtml(String(displayValue))}</div>`;
      }

      formHtml += '</div>';
    }

    formHtml += '</div>';
    return formHtml;
  }

  private static formatFieldName(fieldName: string): string {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .replace(/_/g, ' ')
      .trim();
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

  private static mapShowAsStatus(
    showAs?: string,
  ): 'free' | 'busy' | 'tentative' | 'out-of-office' {
    switch (showAs) {
      case 'free':
        return 'free';
      case 'tentative':
        return 'tentative';
      case 'out-of-office':
        return 'out-of-office';
      default:
        return 'busy';
    }
  }

  static mapToEwsAppointment(
    appointment: AppointmentSyncDto,
  ): EwsAppointmentData {
    return {
      subject: appointment.title || '',
      body: appointment.description || '',
      start:
        appointment.startTime instanceof Date
          ? appointment.startTime
          : new Date(appointment.startTime),
      end:
        appointment.endTime instanceof Date
          ? appointment.endTime
          : new Date(appointment.endTime),
      location: appointment.location || '',
      showAs: appointment.showAs || 'busy',
      attendees:
        appointment.attendees?.map((a) => ({ email: a.email, name: a.name })) ||
        [],
    };
  }

  static applyToEwsAppointment(
    ewsAppointment: ews.Appointment,
    data: EwsAppointmentData,
  ): void {
    ewsAppointment.Subject = data.subject;
    ewsAppointment.Body = new ews.MessageBody(BodyType.HTML, data.body || '');
    ewsAppointment.Start = ews.DateTime.Parse(data.start.toISOString());
    ewsAppointment.End = ews.DateTime.Parse(data.end.toISOString());
    ewsAppointment.Location = data.location || '';
    ewsAppointment.LegacyFreeBusyStatus = this.mapToFreeBusyStatus(data.showAs);
  }

  static generateSyncToken(): KerioAppointmentToken {
    const token = uuidv4();
    const hash = crypto
      .createHash('sha256')
      .update(`${token}:${Date.now()}`)
      .digest('hex');

    return { token, hash };
  }

  static shouldIgnoreAppointment(bodyText: string): boolean {
    if (!bodyText) return false;
    return bodyText.includes(KERIO_CONSTANTS.SYNC_TOKEN_PREFIX);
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

  private static mapAttendees(ewsAppointment: ews.Appointment): AttendeeDto[] {
    const attendees: AttendeeDto[] = [];

    if (
      ewsAppointment.RequiredAttendees &&
      ewsAppointment.RequiredAttendees.Count > 0
    ) {
      for (let i = 0; i < ewsAppointment.RequiredAttendees.Count; i++) {
        const attendee = (ewsAppointment.RequiredAttendees as any)[i];
        if (attendee && attendee.Address) {
          attendees.push({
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
          attendees.push({
            email: attendee.Address,
            name: attendee.Name || undefined,
            type: 'optional',
          });
        }
      }
    }

    return attendees;
  }

  private static formatStepName(stepName: string): string {
    return stepName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .replace(/_/g, ' ')
      .trim();
  }

  private static formatFieldValue(fieldValue: any): string {
    if (Array.isArray(fieldValue)) {
      return fieldValue.join(', ');
    }
    if (typeof fieldValue === 'object' && fieldValue !== null) {
      return JSON.stringify(fieldValue);
    }
    return String(fieldValue);
  }
}
