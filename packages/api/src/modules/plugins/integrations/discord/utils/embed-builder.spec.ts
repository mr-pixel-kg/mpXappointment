import { AppointmentTimeKind } from '../../../../appointments/enums/appointment-time-kind.enum';
import { PluginEventType } from '../../../constants/plugin.constants';
import type { AppointmentEventData } from '../../../infrastructure/interfaces/event-handler.interface';
import type { DiscordEmbedField, DiscordPluginConfig } from '../types/discord.types';
import { buildDiscordPayload } from './embed-builder';

describe('buildDiscordPayload all-day rendering', () => {
  const config = {} as DiscordPluginConfig;

  const buildData = (overrides: Record<string, unknown>): AppointmentEventData =>
    ({
      appointment: {
        start: new Date('2026-08-10T00:00:00Z'),
        end: new Date('2026-08-13T00:00:00Z'),
        timeKind: AppointmentTimeKind.TIMED,
        startDate: null,
        endDate: null,
        attendeeInfo: { firstName: 'Ada', lastName: 'Lovelace' },
        ...overrides,
      },
      calendar: { name: 'Main', timezone: 'UTC' },
    }) as unknown as AppointmentEventData;

  const fieldsOf = (data: AppointmentEventData): Record<string, string> => {
    const payload = buildDiscordPayload(PluginEventType.APPOINTMENT_CREATED, data, config);
    const fields = payload.embeds[0].fields as DiscordEmbedField[];
    return Object.fromEntries(fields.map((f) => [f.name, f.value]));
  };

  const allDayData = (startDate: string, endDate: string) =>
    buildData({ timeKind: AppointmentTimeKind.ALL_DAY, startDate, endDate });

  it('renders "All day" instead of a 00:00 time range', () => {
    const fields = fieldsOf(allDayData('2026-08-10', '2026-08-13'));

    expect(fields.Time).toBe('All day');
    expect(fields.Time).not.toContain('00:00');
  });

  it('renders a day count instead of a minute duration', () => {
    const fields = fieldsOf(allDayData('2026-08-10', '2026-08-13'));

    expect(fields.Duration).toBe('3 days');
    expect(fields.Duration).not.toContain('min');
  });

  it('renders the inclusive last date, not the exclusive end date', () => {
    const fields = fieldsOf(allDayData('2026-08-10', '2026-08-13'));

    expect(fields.Date).toContain('August 10');
    expect(fields.Date).toContain('12');
    expect(fields.Date).not.toContain('13');
  });

  it('collapses a single-day all-day span to one date and "1 day"', () => {
    const fields = fieldsOf(allDayData('2026-08-10', '2026-08-11'));

    expect(fields.Duration).toBe('1 day');
    expect(fields.Date).toContain('August 10');
    expect(fields.Date).not.toContain('11');
  });

  it('still renders a time range and minute duration for timed appointments', () => {
    const fields = fieldsOf(
      buildData({
        start: new Date('2026-08-10T09:00:00Z'),
        end: new Date('2026-08-10T09:30:00Z'),
      }),
    );

    expect(fields.Time).toContain('–');
    expect(fields.Duration).toBe('30 min');
  });
});
