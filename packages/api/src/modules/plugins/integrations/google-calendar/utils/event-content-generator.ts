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

export function generateAppointmentDescription(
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

  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || t('eventBody.unknown');

  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  const timeValue = allDay ? t('eventBody.allDay') : `${startTime} - ${endTime}`;
  const durationValue = allDay
    ? formatDayCount(allDayDayCount(allDay), t)
    : `${durationMinutes} ${t('eventBody.durationUnit')}`;

  const lines: string[] = [];

  lines.push(`<b>${escape(t('eventBody.attendee'))}</b>`);
  lines.push(`${escape(t('eventBody.name'))} ${escape(attendeeName)}`);
  if (attendee?.email) {
    lines.push(
      `${escape(t('eventBody.email'))} <a href="mailto:${escape(attendee.email)}">${escape(attendee.email)}</a>`,
    );
  }
  if (attendee?.phone) {
    lines.push(
      `${escape(t('eventBody.phone'))} <a href="tel:${escape(attendee.phone)}">${escape(attendee.phone)}</a>`,
    );
  }

  lines.push('');
  lines.push(`<b>${escape(t('eventBody.schedule'))}</b>`);
  lines.push(`${escape(t('eventBody.date'))} ${escape(dateStr)}`);
  lines.push(`${escape(t('eventBody.time'))} ${escape(timeValue)}`);
  lines.push(`${escape(t('eventBody.duration'))} ${escape(durationValue)}`);
  lines.push(`${escape(t('eventBody.calendar'))} ${escape(calendar.name)}`);
  lines.push(`${escape(t('eventBody.timezone'))} ${escape(calendar.timezone)}`);
  if (data.group && data.group.memberNames.length > 0) {
    lines.push(
      `${escape(t('eventBody.groupMembers'))} ${escape(data.group.memberNames.join(', '))}`,
    );
  }

  const address = formatAttendeeAddress(extracted);
  const hasAdditionalInfo =
    extracted?.appointmentType ||
    extracted?.company ||
    extracted?.jobTitle ||
    extracted?.title ||
    extracted?.location ||
    address;

  if (hasAdditionalInfo) {
    lines.push('');
    lines.push(`<b>${escape(t('eventBody.additionalInfo'))}</b>`);
    if (extracted?.appointmentType) {
      lines.push(`${escape(t('eventBody.type'))} ${escape(String(extracted.appointmentType))}`);
    }
    if (extracted?.company) {
      lines.push(`${escape(t('eventBody.company'))} ${escape(String(extracted.company))}`);
    }
    if (extracted?.jobTitle) {
      lines.push(`${escape(t('eventBody.jobTitle'))} ${escape(String(extracted.jobTitle))}`);
    }
    if (extracted?.title) {
      lines.push(`${escape(t('eventBody.title'))} ${escape(String(extracted.title))}`);
    }
    if (address) {
      lines.push(`${escape(t('eventBody.address'))} ${escape(address)}`);
    }
    if (extracted?.location) {
      lines.push(`${escape(t('eventBody.location'))} ${escape(String(extracted.location))}`);
    }
  }

  if (extracted?.notes) {
    lines.push('');
    lines.push(`<b>${escape(t('eventBody.notes'))}</b>`);
    lines.push(escape(String(extracted.notes)));
  }

  if (organization) {
    lines.push('');
    lines.push(`<b>${escape(t('eventBody.organization'))}</b>`);
    lines.push(escape(organization.name));
  }

  if (options?.cancelled) {
    lines.push('');
    const reasonSuffix = data.reason ? ` — ${escape(data.reason)}` : '';
    lines.push(`<b>✗ ${escape(t('eventBody.cancelled'))}</b>${reasonSuffix}`);
  } else if (isConfirmed) {
    lines.push('');
    lines.push(`<b>✓ ${escape(t('eventBody.confirmed'))}</b>`);
  }

  const showConfirmLink = urls?.confirmationUrl && !isConfirmed;
  const showCancelLink = urls?.cancellationUrl;
  const showDashboardLink = urls?.dashboardUrl;

  if (showConfirmLink || showCancelLink || showDashboardLink) {
    lines.push('');
    lines.push(`<b>${escape(t('eventBody.actions'))}</b>`);
    if (showConfirmLink) {
      lines.push(
        `<a href="${escape(urls.confirmationUrl)}">${escape(t('eventBody.confirmAppointment'))}</a>`,
      );
    }
    if (showCancelLink) {
      lines.push(
        `<a href="${escape(urls.cancellationUrl)}">${escape(t('eventBody.cancelAppointment'))}</a>`,
      );
    }
    if (showDashboardLink) {
      lines.push(
        `<a href="${escape(urls.dashboardUrl)}">${escape(t('eventBody.viewInDashboard'))}</a>`,
      );
    }
  }

  lines.push('');
  lines.push(`${escape(t('eventBody.appointmentId'))} ${escape(appointment.id)}`);
  lines.push(`${escape(t('eventBody.created'))} ${appointment.createdAt.toISOString()}`);

  return lines.join('<br>');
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
