import { escape } from 'lodash';

import type { AppointmentEventData } from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginTranslator } from '../../../infrastructure/services/plugin-i18n.service';

const LANG_TO_LOCALE: Record<string, string> = {
  en: 'en-US',
  de: 'de-DE',
};

function resolveLocale(lang: string): string {
  return LANG_TO_LOCALE[lang] ?? 'en-US';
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

  const dateStr = appointment.start.toLocaleDateString(locale, {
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
  lines.push(`${escape(t('eventBody.time'))} ${escape(startTime)} - ${escape(endTime)}`);
  lines.push(
    `${escape(t('eventBody.duration'))} ${durationMinutes} ${escape(t('eventBody.durationUnit'))}`,
  );
  lines.push(`${escape(t('eventBody.calendar'))} ${escape(calendar.name)}`);
  lines.push(`${escape(t('eventBody.timezone'))} ${escape(calendar.timezone)}`);

  const hasAdditionalInfo =
    extracted?.appointmentType || extracted?.company || extracted?.title || extracted?.location;

  if (hasAdditionalInfo) {
    lines.push('');
    lines.push(`<b>${escape(t('eventBody.additionalInfo'))}</b>`);
    if (extracted?.appointmentType) {
      lines.push(`${escape(t('eventBody.type'))} ${escape(String(extracted.appointmentType))}`);
    }
    if (extracted?.company) {
      lines.push(`${escape(t('eventBody.company'))} ${escape(String(extracted.company))}`);
    }
    if (extracted?.title) {
      lines.push(`${escape(t('eventBody.title'))} ${escape(String(extracted.title))}`);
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
    date: appointment.start.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: calendar.timezone,
    }),
    time: appointment.start.toLocaleTimeString(locale, {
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

  return result || i18n.t('eventBody.appointment', { lang });
}
