export type IcsEventStatus = 'confirmed' | 'tentative' | 'cancelled';

export interface IcsAllDayInterval {
  startDate: string;
  endDate: string;
}

export interface IcsEventData {
  uid: string;
  start: Date;
  end: Date;
  allDay?: IcsAllDayInterval;
  summary: string;
  timezone: string;
  status: IcsEventStatus;
  description?: string;
  organizer?: { name: string; email: string };
  attendee?: { name: string; email: string };
  sequence?: number;
  url?: string;
  location?: string;
}

export interface IcsAttachment {
  filename: string;
  content: string;
  contentType: string;
  encoding: 'base64';
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function formatIcsDate(date: Date, timezone: string): string {
  const formatted = date.toLocaleString('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const match = formatted.match(/(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2}):(\d{2})/);
  if (!match) {
    const y = date.getUTCFullYear();
    const m = pad(date.getUTCMonth() + 1);
    const d = pad(date.getUTCDate());
    const h = pad(date.getUTCHours());
    const min = pad(date.getUTCMinutes());
    const s = pad(date.getUTCSeconds());
    return `${y}${m}${d}T${h}${min}${s}`;
  }

  const [, month, day, year, hour, minute, second] = match;
  return `${year}${month}${day}T${hour}${minute}${second}`;
}

function formatIcsDateOnly(date: string): string {
  return date.replace(/-/g, '');
}

function formatIcsDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = pad(date.getUTCMonth() + 1);
  const d = pad(date.getUTCDate());
  const h = pad(date.getUTCHours());
  const min = pad(date.getUTCMinutes());
  const s = pad(date.getUTCSeconds());
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

const STATUS_MAP: Record<IcsEventStatus, string> = {
  confirmed: 'CONFIRMED',
  tentative: 'TENTATIVE',
  cancelled: 'CANCELLED',
};

export function generateIcsContent(data: IcsEventData): string {
  const method = data.status === 'cancelled' ? 'CANCEL' : 'REQUEST';
  const status = STATUS_MAP[data.status];
  const sequence = data.sequence ?? 0;
  const uid = `${data.uid}@mpxappointment`;
  const dtstamp = formatIcsDateUtc(new Date());

  const timeLines = data.allDay
    ? [
        `DTSTART;VALUE=DATE:${formatIcsDateOnly(data.allDay.startDate)}`,
        `DTEND;VALUE=DATE:${formatIcsDateOnly(data.allDay.endDate)}`,
      ]
    : [
        `DTSTART;TZID=${data.timezone}:${formatIcsDate(data.start, data.timezone)}`,
        `DTEND;TZID=${data.timezone}:${formatIcsDate(data.end, data.timezone)}`,
      ];

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//mpXappointment//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    ...timeLines,
    `SUMMARY:${escapeIcsText(data.summary)}`,
    `STATUS:${status}`,
    `SEQUENCE:${sequence}`,
  ];

  if (data.description) {
    lines.push(`DESCRIPTION:${escapeIcsText(data.description)}`);
  }

  if (data.location) {
    lines.push(`LOCATION:${escapeIcsText(data.location)}`);
  }

  if (data.url) {
    lines.push(`URL;VALUE=URI:${data.url}`);
  }

  if (data.organizer) {
    lines.push(`ORGANIZER;CN=${escapeIcsText(data.organizer.name)}:mailto:${data.organizer.email}`);
  }

  if (data.attendee) {
    lines.push(
      `ATTENDEE;CN=${escapeIcsText(data.attendee.name)};RSVP=TRUE:mailto:${data.attendee.email}`,
    );
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');

  return lines.join('\r\n') + '\r\n';
}

export function generateIcsAttachment(data: IcsEventData): IcsAttachment {
  const content = generateIcsContent(data);
  const method = data.status === 'cancelled' ? 'CANCEL' : 'REQUEST';

  return {
    filename: 'appointment.ics',
    content: Buffer.from(content, 'utf-8').toString('base64'),
    contentType: `text/calendar; method=${method}`,
    encoding: 'base64',
  };
}
