import { PluginEventType } from '../../../constants/plugin.constants';
import type { AppointmentEventData } from '../../../infrastructure/interfaces/event-handler.interface';
import {
  DISCORD_COLORS,
  type DiscordEmbed,
  type DiscordEmbedField,
  type DiscordPluginConfig,
  type DiscordWebhookPayload,
} from '../types/discord.types';

export function buildDiscordPayload(
  eventType: PluginEventType,
  data: AppointmentEventData,
  config: DiscordPluginConfig,
): DiscordWebhookPayload {
  const embed = buildEmbed(eventType, data, config);
  const mentionContent = config.mentionRole ? `<@&${config.mentionRole}>` : undefined;

  return {
    username: config.usernameOverride || 'mpXappointment',
    avatar_url: config.avatarUrlOverride,
    content: mentionContent,
    embeds: [embed],
  };
}

function buildEmbed(
  eventType: PluginEventType,
  data: AppointmentEventData,
  config: DiscordPluginConfig,
): DiscordEmbed {
  const { appointment, calendar, formSubmission, calendarForm, organization, urls } = data;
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
  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));
  const attendeeName =
    [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || 'Unknown';

  const title = resolveTitle(eventType, data, config);
  const color = resolveColor(eventType);
  const description = resolveDescription(eventType, data.reason);

  const fields: DiscordEmbedField[] = [
    { name: 'Name', value: attendeeName, inline: true },
    ...(attendee?.email ? [{ name: 'Email', value: attendee.email, inline: true }] : []),
    ...(attendee?.phone ? [{ name: 'Phone', value: attendee.phone, inline: true }] : []),
    { name: 'Date', value: dateStr, inline: false },
    { name: 'Time', value: `${startTime} – ${endTime}`, inline: true },
    { name: 'Duration', value: `${durationMinutes} min`, inline: true },
    { name: 'Calendar', value: calendar.name, inline: true },
    ...(extracted?.appointmentType
      ? [{ name: 'Type', value: String(extracted.appointmentType), inline: true }]
      : []),
    ...(extracted?.location
      ? [{ name: 'Location', value: String(extracted.location), inline: true }]
      : []),
    ...(extracted?.company
      ? [{ name: 'Company', value: String(extracted.company), inline: true }]
      : []),
    ...(extracted?.notes
      ? [{ name: 'Notes', value: truncate(String(extracted.notes), 1024), inline: false }]
      : []),
    ...(organization ? [{ name: 'Organization', value: organization.name, inline: true }] : []),
    ...(urls?.dashboardUrl
      ? [{ name: 'Dashboard', value: `[View](${urls.dashboardUrl})`, inline: true }]
      : []),
    ...(urls?.confirmationUrl && eventType === PluginEventType.APPOINTMENT_CREATED
      ? [{ name: 'Confirm', value: `[Confirm Appointment](${urls.confirmationUrl})`, inline: true }]
      : []),
    ...(urls?.cancellationUrl
      ? [{ name: 'Cancel', value: `[Cancel Appointment](${urls.cancellationUrl})`, inline: true }]
      : []),
  ];

  return {
    title,
    description,
    color,
    fields,
    footer: { text: `Appointment ID: ${appointment.id}` },
    timestamp: appointment.start.toISOString(),
  };
}

function resolveTitle(
  eventType: PluginEventType,
  data: AppointmentEventData,
  config: DiscordPluginConfig,
): string {
  if (config.messageTemplate) {
    return applyTemplate(config.messageTemplate, data);
  }

  const eventLabels: Record<string, string> = {
    [PluginEventType.APPOINTMENT_CREATED]: 'New Appointment Booked',
    [PluginEventType.APPOINTMENT_CONFIRMED]: 'Appointment Confirmed',
    [PluginEventType.APPOINTMENT_CANCELLED]: 'Appointment Cancelled',
    [PluginEventType.APPOINTMENT_UPDATED]: 'Appointment Updated',
  };

  return eventLabels[eventType] ?? 'Appointment Event';
}

function resolveColor(eventType: PluginEventType): number {
  switch (eventType) {
    case PluginEventType.APPOINTMENT_CREATED:
      return DISCORD_COLORS.CREATED;
    case PluginEventType.APPOINTMENT_CONFIRMED:
      return DISCORD_COLORS.CONFIRMED;
    case PluginEventType.APPOINTMENT_CANCELLED:
      return DISCORD_COLORS.CANCELLED;
    case PluginEventType.APPOINTMENT_UPDATED:
      return DISCORD_COLORS.UPDATED;
    default:
      return DISCORD_COLORS.UPDATED;
  }
}

function resolveDescription(eventType: PluginEventType, reason?: string): string | undefined {
  if (eventType === PluginEventType.APPOINTMENT_CANCELLED && reason) {
    return `Cancellation reason: ${reason}`;
  }
  return undefined;
}

function applyTemplate(template: string, data: AppointmentEventData): string {
  const { appointment, calendar, formSubmission, calendarForm, organization } = data;
  const attendee = appointment.attendeeInfo;
  const extracted = formSubmission?.extractedFields;
  const durationMinutes =
    calendarForm?.slotDuration ||
    Math.round((appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000));

  const vars: Record<string, string> = {
    appointeeName: [attendee?.firstName, attendee?.lastName].filter(Boolean).join(' ') || '',
    appointeeEmail: attendee?.email || '',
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
    calendarName: calendar.name || '',
    reason: data.reason || '',
    serviceName: extracted?.appointmentType ? String(extracted.appointmentType) : '',
    duration: String(durationMinutes),
    organizationName: organization?.name || '',
  };

  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    vars[key] !== undefined ? vars[key] : match,
  );
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max - 1) + '\u2026' : str;
}
