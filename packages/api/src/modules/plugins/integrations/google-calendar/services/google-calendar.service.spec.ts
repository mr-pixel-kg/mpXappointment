import { NotFoundException } from '@nestjs/common';
import type { calendar_v3 } from '@googleapis/calendar';

import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import { GoogleAuthService } from './google-auth.service';
import { GoogleCalendarService } from './google-calendar.service';

describe('GoogleCalendarService all-day payloads', () => {
  let service: GoogleCalendarService;
  let inserted: calendar_v3.Schema$Event;
  let patched: calendar_v3.Schema$Event;

  beforeEach(() => {
    inserted = {};
    patched = {};

    service = new GoogleCalendarService(
      {} as CalendarPluginsService,
      {} as PluginInternalDataService,
      {} as GoogleAuthService,
    );

    const client = {
      events: {
        insert: (params: { requestBody: calendar_v3.Schema$Event }) => {
          inserted = params.requestBody;
          return Promise.resolve({ data: { id: 'google-event-1' } });
        },
        patch: (params: { requestBody: calendar_v3.Schema$Event }) => {
          patched = params.requestBody;
          return Promise.resolve({ data: { id: 'google-event-1' } });
        },
      },
    } as unknown as calendar_v3.Calendar;

    jest
      .spyOn(
        service as unknown as { getClient: (id: string) => Promise<calendar_v3.Calendar> },
        'getClient',
      )
      .mockResolvedValue(client);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const eventData = {
    summary: 'All-day booking',
    start: new Date('2026-08-10T00:00:00Z'),
    end: new Date('2026-08-13T00:00:00Z'),
    timeZone: 'Europe/Berlin',
  };

  describe('createEvent', () => {
    it('emits bare date fields for an all-day event', async () => {
      await service.createEvent('cal-1', 'google-cal', {
        ...eventData,
        allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
      });

      expect(inserted.start).toEqual({ date: '2026-08-10' });
      expect(inserted.end).toEqual({ date: '2026-08-13' });
    });

    it('omits timeZone entirely on all-day events, which Google rejects alongside date', async () => {
      await service.createEvent('cal-1', 'google-cal', {
        ...eventData,
        allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
      });

      expect(inserted.start).not.toHaveProperty('timeZone');
      expect(inserted.end).not.toHaveProperty('timeZone');
      expect(inserted.start).not.toHaveProperty('dateTime');
      expect(inserted.end).not.toHaveProperty('dateTime');
    });

    it('passes the exclusive end date through without adjustment', async () => {
      await service.createEvent('cal-1', 'google-cal', {
        ...eventData,
        allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
      });

      expect(inserted.end?.date).toBe('2026-08-13');
    });

    it('emits dateTime with a timeZone for a timed event', async () => {
      await service.createEvent('cal-1', 'google-cal', eventData);

      expect(inserted.start).toEqual({
        dateTime: '2026-08-10T00:00:00.000Z',
        timeZone: 'Europe/Berlin',
      });
      expect(inserted.start).not.toHaveProperty('date');
    });
  });

  describe('updateEvent', () => {
    it('patches start and end together as dates for an all-day event', async () => {
      await service.updateEvent('cal-1', 'google-cal', 'event-1', {
        ...eventData,
        allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
      });

      expect(patched.start).toEqual({ date: '2026-08-10' });
      expect(patched.end).toEqual({ date: '2026-08-13' });
    });

    it('never mixes a date start with a dateTime end', async () => {
      await service.updateEvent('cal-1', 'google-cal', 'event-1', {
        ...eventData,
        allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
      });

      expect(Boolean(patched.start?.date)).toBe(Boolean(patched.end?.date));
      expect(Boolean(patched.start?.dateTime)).toBe(Boolean(patched.end?.dateTime));
    });

    it('leaves times untouched when the patch carries no start or end', async () => {
      await service.updateEvent('cal-1', 'google-cal', 'event-1', { description: 'confirmed' });

      expect(patched.start).toBeUndefined();
      expect(patched.end).toBeUndefined();
      expect(patched.description).toBe('confirmed');
    });
  });
});

describe('GoogleCalendarService.isConnected', () => {
  const buildService = (getCalendarInternalData: jest.Mock) =>
    new GoogleCalendarService(
      {} as CalendarPluginsService,
      { getCalendarInternalData } as unknown as PluginInternalDataService,
      {} as GoogleAuthService,
    );

  it('reports connected when a refresh token exists', async () => {
    const service = buildService(jest.fn().mockResolvedValue({ refreshToken: 'token' }));

    await expect(service.isConnected('cal-1')).resolves.toBe(true);
  });

  it('reports disconnected when the plugin was never configured', async () => {
    const service = buildService(jest.fn().mockRejectedValue(new NotFoundException('missing')));

    await expect(service.isConnected('cal-1')).resolves.toBe(false);
  });

  it('reports disconnected when configuration exists without a refresh token', async () => {
    const service = buildService(jest.fn().mockResolvedValue({}));

    await expect(service.isConnected('cal-1')).resolves.toBe(false);
  });

  it('propagates infrastructure failures instead of reporting disconnected', async () => {
    const service = buildService(jest.fn().mockRejectedValue(new Error('database unavailable')));

    await expect(service.isConnected('cal-1')).rejects.toThrow('database unavailable');
  });
});
