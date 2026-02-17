import { escape } from 'lodash';

import type { AppointmentEventData } from '../../../infrastructure/interfaces/event-handler.interface';

export function generateAppointmentHtmlBody(
  data: AppointmentEventData,
  options?: { confirmed?: boolean; cancelled?: boolean },
): string {
  const { appointment, calendar, formSubmission, calendarForm, organization, urls } = data;
  const isConfirmed = options?.confirmed ?? false;
  const attendee = appointment.attendeeInfo;
  const extracted = formSubmission?.extractedFields;

  const dateStr = appointment.start.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: calendar.timezone,
  });
  const startTime = appointment.start.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: calendar.timezone,
  });
  const endTime = appointment.end.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: calendar.timezone,
  });

  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || 'Unknown';

  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  let html = `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; color: #1f2937;">
  <h2 style="color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px;">
    Appointment Details
  </h2>

  <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Attendee</h3>
  <table style="border-collapse: collapse;">
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Name:</td><td>${escape(attendeeName)}</td></tr>`;

  if (attendee?.email) {
    html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Email:</td><td><a href="mailto:${escape(attendee.email)}" style="color: #2563eb;">${escape(attendee.email)}</a></td></tr>`;
  }
  if (attendee?.phone) {
    html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Phone:</td><td><a href="tel:${escape(attendee.phone)}" style="color: #2563eb;">${escape(attendee.phone)}</a></td></tr>`;
  }

  html += `
  </table>

  <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Schedule</h3>
  <table style="border-collapse: collapse;">
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Date:</td><td>${escape(dateStr)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Time:</td><td>${escape(startTime)} - ${escape(endTime)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Duration:</td><td>${durationMinutes} min</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Calendar:</td><td>${escape(calendar.name)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Timezone:</td><td>${escape(calendar.timezone)}</td></tr>
  </table>`;

  const hasAdditionalInfo =
    extracted?.appointmentType || extracted?.company || extracted?.title || extracted?.location;

  if (hasAdditionalInfo) {
    html += `<h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Additional Info</h3>
    <table style="border-collapse: collapse;">`;

    if (extracted?.appointmentType) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Type:</td><td>${escape(String(extracted.appointmentType))}</td></tr>`;
    }
    if (extracted?.company) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Company:</td><td>${escape(String(extracted.company))}</td></tr>`;
    }
    if (extracted?.title) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Title:</td><td>${escape(String(extracted.title))}</td></tr>`;
    }
    if (extracted?.location) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">Location:</td><td>${escape(String(extracted.location))}</td></tr>`;
    }

    html += `</table>`;
  }

  if (extracted?.notes) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Notes</h3>
    <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; white-space: pre-wrap;">${escape(String(extracted.notes))}</div>`;
  }

  if (organization) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Organization</h3>
    <p style="margin: 0;">${escape(organization.name)}</p>`;
  }

  if (options?.cancelled) {
    html += `
    <div style="margin-top: 20px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;">
      <span style="color: #dc2626; font-weight: 600;">&#10007; Cancelled</span>
      ${data.reason ? `<span style="color: #991b1b; margin-left: 8px;">&mdash; ${escape(data.reason)}</span>` : ''}
    </div>`;
  } else if (isConfirmed) {
    html += `
    <div style="margin-top: 20px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px;">
      <span style="color: #16a34a; font-weight: 600;">&#10003; Confirmed</span>
    </div>`;
  }

  const showConfirmButton = urls?.confirmationUrl && !isConfirmed;
  const showCancelButton = urls?.cancellationUrl;
  const showDashboardButton = urls?.dashboardUrl;

  if (showConfirmButton || showCancelButton || showDashboardButton) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">Actions</h3>
    <div style="margin-top: 12px;">`;

    if (showConfirmButton) {
      html += `<a href="${escape(urls.confirmationUrl)}" style="display: inline-block; padding: 10px 20px; background: #22c55e; color: white; text-decoration: none; border-radius: 6px; margin-right: 8px; margin-bottom: 8px; font-weight: 500;">Confirm Appointment</a>`;
    }
    if (showCancelButton) {
      html += `<a href="${escape(urls.cancellationUrl)}" style="display: inline-block; padding: 10px 20px; background: #ef4444; color: white; text-decoration: none; border-radius: 6px; margin-right: 8px; margin-bottom: 8px; font-weight: 500;">Cancel Appointment</a>`;
    }
    if (showDashboardButton) {
      html += `<a href="${escape(urls.dashboardUrl)}" style="display: inline-block; padding: 10px 20px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; margin-bottom: 8px; font-weight: 500;">View in Dashboard</a>`;
    }

    html += `</div>`;
  }

  html += `
  <hr style="margin-top: 24px; border: none; border-top: 1px solid #e5e7eb;">
  <p style="font-size: 12px; color: #9ca3af; margin-top: 12px;">
    Appointment ID: ${escape(appointment.id)}<br>
    Created: ${appointment.createdAt.toISOString()}
  </p>
</div>`;

  return html;
}

export function generateAppointmentSubject(data: AppointmentEventData, template?: string): string {
  const { appointment, calendar, formSubmission, calendarForm, organization } = data;
  const attendee = appointment.attendeeInfo;
  const extracted = formSubmission?.extractedFields;

  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || 'Appointment';

  if (!template) {
    const appointmentType = extracted?.appointmentType;
    return appointmentType ? `${attendeeName} - ${appointmentType}` : attendeeName;
  }

  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  const variables: Record<string, string> = {
    attendeeFirstName: attendee?.firstName || '',
    attendeeName,
    attendeeEmail: attendee?.email || '',
    appointmentType: extracted?.appointmentType ? String(extracted.appointmentType) : '',
    date: appointment.start.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: calendar.timezone,
    }),
    time: appointment.start.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: calendar.timezone,
    }),
    duration: String(durationMinutes),
    formName: calendarForm?.name || '',
    calendarName: calendar.name || '',
    organizationName: organization?.name || '',
    location: extracted?.location ? String(extracted.location) : '',
    company: extracted?.company ? String(extracted.company) : '',
    notes: extracted?.notes ? String(extracted.notes) : '',
  };

  let result = template.replace(/\{(\w+)\}/g, (match, key: string) => {
    return variables[key] !== undefined ? variables[key] : match;
  });

  result = result.replace(/\{field:(\w+)\}/g, (_match, fieldName: string) => {
    const value = extracted?.[fieldName] ?? formSubmission?.data?.[fieldName];
    if (value === undefined || value === null) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value as string | number | boolean);
  });

  result = result
    .replace(/\s*-\s*$/g, '')
    .replace(/^\s*-\s*/g, '')
    .trim();

  return result || 'Appointment';
}
