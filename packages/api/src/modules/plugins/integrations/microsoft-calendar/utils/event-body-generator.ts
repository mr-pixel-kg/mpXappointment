import { escape } from 'lodash';

import {
  type AllDayInterval,
  allDayDayCount,
  allDayInclusiveLastDate,
  resolveAppointmentAllDay,
} from '../../../../appointments/utils/all-day-interval';
import { formatAttendeeAddress } from '../../../../appointments/utils/attendee-info';
import type { AppointmentEventData } from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginTranslator } from '../../../infrastructure/services/plugin-i18n.service';

const LANG_TO_LOCALE: Record<string, string> = {
  en: 'en-US',
  de: 'de-DE',
};

function resolveLocale(lang: string): string {
  return LANG_TO_LOCALE[lang] ?? 'en-US';
}

function formatAllDayDateRange(interval: AllDayInterval, locale: string): string {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  };
  const first = new Date(`${interval.startDate}T00:00:00Z`);
  const last = new Date(`${allDayInclusiveLastDate(interval)}T00:00:00Z`);

  if (first.getTime() === last.getTime()) {
    return first.toLocaleDateString(locale, { weekday: 'long', ...options });
  }

  return new Intl.DateTimeFormat(locale, options).formatRange(first, last);
}

function formatDayCount(days: number, t: (key: string) => string): string {
  return `${days} ${days === 1 ? t('eventBody.dayUnit') : t('eventBody.dayUnitPlural')}`;
}

export function generateAppointmentHtmlBody(
  data: AppointmentEventData,
  options: { confirmed?: boolean; cancelled?: boolean } | undefined,
  i18n: PluginTranslator,
  lang: string,
): string {
  const { appointment, calendar, formSubmission, calendarForm, organization, urls } = data;
  const isConfirmed = options?.confirmed ?? false;
  const attendee = appointment.attendeeInfo;
  const extracted = formSubmission?.extractedFields;
  const locale = resolveLocale(lang);
  const t = (key: string) => i18n.t(key, { lang });

  const allDay = resolveAppointmentAllDay(appointment);

  const dateStr = allDay
    ? formatAllDayDateRange(allDay, locale)
    : appointment.start.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: calendar.timezone,
      });
  const startTime = appointment.start.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: calendar.timezone,
  });
  const endTime = appointment.end.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: calendar.timezone,
  });
  const timeValue = allDay ? t('eventBody.allDay') : `${startTime} - ${endTime}`;

  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || t('eventBody.unknown');

  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  const durationValue = allDay
    ? formatDayCount(allDayDayCount(allDay), t)
    : `${durationMinutes} ${t('eventBody.durationUnit')}`;

  let html = `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; color: #1f2937;">
  <h2 style="color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px;">
    ${escape(t('eventBody.appointmentDetails'))}
  </h2>

  <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.attendee'))}</h3>
  <table style="border-collapse: collapse;">
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.name'))}</td><td>${escape(attendeeName)}</td></tr>`;

  if (attendee?.email) {
    html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.email'))}</td><td><a href="mailto:${escape(attendee.email)}" style="color: #2563eb;">${escape(attendee.email)}</a></td></tr>`;
  }
  if (attendee?.phone) {
    html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.phone'))}</td><td><a href="tel:${escape(attendee.phone)}" style="color: #2563eb;">${escape(attendee.phone)}</a></td></tr>`;
  }

  html += `
  </table>

  <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.schedule'))}</h3>
  <table style="border-collapse: collapse;">
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.date'))}</td><td>${escape(dateStr)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.time'))}</td><td>${escape(timeValue)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.duration'))}</td><td>${escape(durationValue)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.calendar'))}</td><td>${escape(calendar.name)}</td></tr>
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.timezone'))}</td><td>${escape(calendar.timezone)}</td></tr>`;

  if (data.group && data.group.memberNames.length > 0) {
    html += `
    <tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.groupMembers'))}</td><td>${escape(data.group.memberNames.join(', '))}</td></tr>`;
  }

  html += `
  </table>`;

  const address = formatAttendeeAddress(extracted);
  const hasAdditionalInfo =
    extracted?.appointmentType ||
    extracted?.company ||
    extracted?.jobTitle ||
    extracted?.title ||
    extracted?.location ||
    address;

  if (hasAdditionalInfo) {
    html += `<h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.additionalInfo'))}</h3>
    <table style="border-collapse: collapse;">`;

    if (extracted?.appointmentType) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.type'))}</td><td>${escape(String(extracted.appointmentType))}</td></tr>`;
    }
    if (extracted?.company) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.company'))}</td><td>${escape(String(extracted.company))}</td></tr>`;
    }
    if (extracted?.jobTitle) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.jobTitle'))}</td><td>${escape(String(extracted.jobTitle))}</td></tr>`;
    }
    if (extracted?.title) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.title'))}</td><td>${escape(String(extracted.title))}</td></tr>`;
    }
    if (address) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.address'))}</td><td>${escape(address)}</td></tr>`;
    }
    if (extracted?.location) {
      html += `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${escape(t('eventBody.location'))}</td><td>${escape(String(extracted.location))}</td></tr>`;
    }

    html += `</table>`;
  }

  if (extracted?.notes) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.notes'))}</h3>
    <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; white-space: pre-wrap;">${escape(String(extracted.notes))}</div>`;
  }

  if (organization) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.organization'))}</h3>
    <p style="margin: 0;">${escape(organization.name)}</p>`;
  }

  if (options?.cancelled) {
    html += `
    <div style="margin-top: 20px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;">
      <span style="color: #dc2626; font-weight: 600;">&#10007; ${escape(t('eventBody.cancelled'))}</span>
      ${data.reason ? `<span style="color: #991b1b; margin-left: 8px;">&mdash; ${escape(data.reason)}</span>` : ''}
    </div>`;
  } else if (isConfirmed) {
    html += `
    <div style="margin-top: 20px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px;">
      <span style="color: #16a34a; font-weight: 600;">&#10003; ${escape(t('eventBody.confirmed'))}</span>
    </div>`;
  }

  const showConfirmButton = urls?.confirmationUrl && !isConfirmed;
  const showCancelButton = urls?.cancellationUrl;
  const showDashboardButton = urls?.dashboardUrl;

  if (showConfirmButton || showCancelButton || showDashboardButton) {
    html += `
    <h3 style="color: #374151; margin-top: 20px; margin-bottom: 12px;">${escape(t('eventBody.actions'))}</h3>
    <div style="margin-top: 12px;">`;

    if (showConfirmButton) {
      html += `<a href="${escape(urls.confirmationUrl)}" style="display: inline-block; padding: 10px 20px; background: #22c55e; color: white; text-decoration: none; border-radius: 6px; margin-right: 8px; margin-bottom: 8px; font-weight: 500;">${escape(t('eventBody.confirmAppointment'))}</a>`;
    }
    if (showCancelButton) {
      html += `<a href="${escape(urls.cancellationUrl)}" style="display: inline-block; padding: 10px 20px; background: #ef4444; color: white; text-decoration: none; border-radius: 6px; margin-right: 8px; margin-bottom: 8px; font-weight: 500;">${escape(t('eventBody.cancelAppointment'))}</a>`;
    }
    if (showDashboardButton) {
      html += `<a href="${escape(urls.dashboardUrl)}" style="display: inline-block; padding: 10px 20px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; margin-bottom: 8px; font-weight: 500;">${escape(t('eventBody.viewInDashboard'))}</a>`;
    }

    html += `</div>`;
  }

  html += `
  <hr style="margin-top: 24px; border: none; border-top: 1px solid #e5e7eb;">
  <p style="font-size: 12px; color: #9ca3af; margin-top: 12px;">
    ${escape(t('eventBody.appointmentId'))} ${escape(appointment.id)}<br>
    ${escape(t('eventBody.created'))} ${appointment.createdAt.toISOString()}
  </p>
</div>`;

  return html;
}

export function generateAppointmentSubject(
  data: AppointmentEventData,
  template: string | undefined,
  i18n: PluginTranslator,
  lang: string,
): string {
  const { appointment, calendar, formSubmission, calendarForm, organization } = data;
  const attendee = appointment.attendeeInfo;
  const extracted = formSubmission?.extractedFields;
  const locale = resolveLocale(lang);

  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') ||
    i18n.t('eventBody.appointment', { lang });

  if (!template) {
    const appointmentType = extracted?.appointmentType;
    const subject = appointmentType ? `${attendeeName} - ${appointmentType}` : attendeeName;
    return data.group ? `${subject} - ${data.group.title}` : subject;
  }

  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  const allDay = resolveAppointmentAllDay(appointment);
  const t = (key: string) => i18n.t(key, { lang });

  const variables: Record<string, string> = {
    attendeeFirstName: attendee?.firstName || '',
    attendeeName,
    attendeeEmail: attendee?.email || '',
    appointmentType: extracted?.appointmentType ? String(extracted.appointmentType) : '',
    date: allDay
      ? formatAllDayDateRange(allDay, locale)
      : appointment.start.toLocaleDateString(locale, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          timeZone: calendar.timezone,
        }),
    time: allDay
      ? t('eventBody.allDay')
      : appointment.start.toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: calendar.timezone,
        }),
    duration: allDay ? String(allDayDayCount(allDay)) : String(durationMinutes),
    formName: calendarForm?.name || '',
    calendarName: calendar.name || '',
    groupTitle: data.group?.title ?? '',
    organizationName: organization?.name || '',
    location: extracted?.location ? String(extracted.location) : '',
    company: extracted?.company ? String(extracted.company) : '',
    jobTitle: extracted?.jobTitle ? String(extracted.jobTitle) : '',
    notes: extracted?.notes ? String(extracted.notes) : '',
  };

  let result = template.replace(/\{(\w+)\}/g, (match, key: string) => {
    return variables[key] !== undefined ? variables[key] : match;
  });

  result = result.replace(/\{field:(\w+)\}/g, (_match, fieldName: string) => {
    const value = extracted?.[fieldName] ?? formSubmission?.data?.[fieldName];
    if (value === undefined || value === null) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return '';
  });

  result = result
    .replace(/\s*-\s*$/g, '')
    .replace(/^\s*-\s*/g, '')
    .trim();

  return result || i18n.t('eventBody.appointment', { lang });
}
