import { NotFoundException } from '@nestjs/common';
import { Client } from '@microsoft/microsoft-graph-client';

import { PluginIdEnum } from '../../../constants/plugin.constants';
import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import { MsalService } from './msal.service';
import { MicrosoftGraphService } from './microsoft-graph.service';
import {
  MicrosoftAuthRevokedError,
  MicrosoftCalendarTruncatedError,
  MicrosoftThrottledError,
} from '../types/microsoft-calendar.types';

interface RequestSpy {
  path: string;
  query?: Record<string, string>;
  select?: string;
  top?: number;
  headers: Record<string, string>;
}

describe('MicrosoftGraphService.getCalendarEvents', () => {
  let service: MicrosoftGraphService;
  let requests: RequestSpy[];
  let responses: unknown[];

  const buildRequest = (path: string) => {
    const spy: RequestSpy = { path, headers: {} };
    requests.push(spy);

    const api = {
      query: (q: Record<string, string>) => {
        spy.query = q;
        return api;
      },
      select: (s: string) => {
        spy.select = s;
        return api;
      },
      top: (n: number) => {
        spy.top = n;
        return api;
      },
      header: (k: string, v: string) => {
        spy.headers[k] = v;
        return api;
      },
      get: () => {
        const next = responses.shift() ?? { value: [] };
        return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
      },
    };

    return api;
  };

  beforeEach(() => {
    requests = [];
    responses = [];

    jest
      .spyOn(Client, 'init')
      .mockReturnValue({ api: buildRequest } as unknown as ReturnType<typeof Client.init>);

    const internalData = {
      getCalendarInternalData: jest.fn().mockResolvedValue({ msalCache: 'cache' }),
      updateCalendarInternalData: jest.fn().mockResolvedValue(undefined),
    } as unknown as PluginInternalDataService;

    const msal = {
      acquireTokenSilent: jest.fn().mockResolvedValue({ accessToken: 'token', cache: 'cache' }),
    } as unknown as MsalService;

    const calendarPlugins = {
      getPluginConfig: jest.fn().mockResolvedValue({ config: {} }),
    } as unknown as CalendarPluginsService;

    service = new MicrosoftGraphService(calendarPlugins, internalData, msal);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const start = new Date('2026-03-02T00:00:00Z');
  const end = new Date('2026-03-03T00:00:00Z');

  it('queries the selected Microsoft calendar, not the default one', async () => {
    await service.getCalendarEvents('cal-1', 'ms-calendar-42', start, end);

    expect(requests[0].path).toBe('/me/calendars/ms-calendar-42/calendarView');
  });

  it('falls back to the default calendar only when none is selected', async () => {
    await service.getCalendarEvents('cal-1', undefined, start, end);

    expect(requests[0].path).toBe('/me/calendar/calendarView');
  });

  it('requests UTC times on every page, including paged requests', async () => {
    responses = [
      { value: [], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next-page' },
      { value: [] },
    ];

    await service.getCalendarEvents('cal-1', 'ms-calendar-42', start, end);

    expect(requests).toHaveLength(2);
    expect(requests[1].path).toBe('https://graph.microsoft.com/v1.0/next-page');
    for (const request of requests) {
      expect(request.headers.Prefer).toBe('outlook.timezone="UTC"');
    }
  });

  it('accumulates events across pages', async () => {
    const item = (subjectStart: string) => ({
      start: { dateTime: subjectStart, timeZone: 'UTC' },
      end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'UTC' },
      showAs: 'busy',
      isAllDay: false,
      isCancelled: false,
    });

    responses = [
      {
        value: [item('2026-03-02T10:00:00.0000000')],
        '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next-page',
      },
      { value: [item('2026-03-02T10:30:00.0000000')] },
    ];

    const events = await service.getCalendarEvents('cal-1', 'ms-calendar-42', start, end);

    expect(events).toHaveLength(2);
    expect(events[0].start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
  });

  it('interprets timezone-less datetimes as UTC', async () => {
    responses = [
      {
        value: [
          {
            start: { dateTime: '2026-03-02T10:00:00.0000000', timeZone: 'UTC' },
            end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'UTC' },
            showAs: 'busy',
          },
        ],
      },
    ];

    const [event] = await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(event.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
    expect(event.end.toISOString()).toBe('2026-03-02T11:00:00.000Z');
  });

  it('converts IANA zoned datetimes to UTC', async () => {
    responses = [
      {
        value: [
          {
            start: { dateTime: '2026-03-02T10:00:00.0000000', timeZone: 'Europe/Berlin' },
            end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'Europe/Berlin' },
            showAs: 'busy',
          },
        ],
      },
    ];

    const [event] = await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(event.start.toISOString()).toBe('2026-03-02T09:00:00.000Z');
  });

  it('falls back to UTC for Windows time zone names rather than emitting an invalid date', async () => {
    responses = [
      {
        value: [
          {
            start: {
              dateTime: '2026-03-02T10:00:00.0000000',
              timeZone: 'W. Europe Standard Time',
            },
            end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'W. Europe Standard Time' },
            showAs: 'busy',
          },
        ],
      },
    ];

    const [event] = await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(Number.isNaN(event.start.getTime())).toBe(false);
    expect(event.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
  });

  it('normalizes unrecognized showAs values to unknown', async () => {
    responses = [
      {
        value: [
          {
            start: { dateTime: '2026-03-02T10:00:00.0000000', timeZone: 'UTC' },
            end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'UTC' },
            showAs: 'somethingNew',
          },
        ],
      },
    ];

    const [event] = await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(event.showAs).toBe('unknown');
    expect(event.isAllDay).toBe(false);
    expect(event.isCancelled).toBe(false);
  });

  it('throws instead of returning truncated results when paging hits the safety limit', async () => {
    responses = Array.from({ length: 50 }, () => ({
      value: [],
      '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next-page',
    }));

    await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toBeInstanceOf(
      MicrosoftCalendarTruncatedError,
    );

    expect(requests).toHaveLength(20);
  });

  it('selects only the fields needed for availability', async () => {
    await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(requests[0].select).toBe('start,end,showAs,isAllDay,isCancelled');
    expect(requests[0].top).toBe(999);
    expect(requests[0].query).toEqual({
      startDateTime: start.toISOString(),
      endDateTime: end.toISOString(),
    });
  });

  it('tags nothing and propagates errors so availability does not silently unblock', async () => {
    jest.spyOn(Client, 'init').mockReturnValue({
      api: () => ({
        query: () => ({
          select: () => ({
            top: () => ({
              header: () => ({ get: () => Promise.reject(new Error('graph down')) }),
            }),
          }),
        }),
      }),
    } as unknown as ReturnType<typeof Client.init>);

    await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toThrow(
      'graph down',
    );
  });

  describe('chunking long ranges', () => {
    const DAY_IN_MS = 86_400_000;

    it('splits a 180 day range into 60 day requests covering the full range', async () => {
      const longEnd = new Date(start.getTime() + 180 * DAY_IN_MS);

      await service.getCalendarEvents('cal-1', 'ms-cal', start, longEnd);

      expect(requests).toHaveLength(3);
      expect(requests[0].query).toEqual({
        startDateTime: start.toISOString(),
        endDateTime: new Date(start.getTime() + 60 * DAY_IN_MS).toISOString(),
      });
      expect(requests[2].query).toEqual({
        startDateTime: new Date(start.getTime() + 120 * DAY_IN_MS).toISOString(),
        endDateTime: longEnd.toISOString(),
      });
    });

    it('issues a single request for a range within one chunk', async () => {
      await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

      expect(requests).toHaveLength(1);
    });

    it('returns no events and issues no request for an empty range', async () => {
      const events = await service.getCalendarEvents('cal-1', 'ms-cal', start, start);

      expect(events).toEqual([]);
      expect(requests).toHaveLength(0);
    });

    it('returns an event appearing in two chunks only once', async () => {
      const duplicate = {
        start: { dateTime: '2026-03-02T10:00:00.0000000', timeZone: 'UTC' },
        end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'UTC' },
        showAs: 'busy',
        isAllDay: false,
        isCancelled: false,
      };
      responses = [{ value: [duplicate] }, { value: [duplicate] }];

      const events = await service.getCalendarEvents(
        'cal-1',
        'ms-cal',
        start,
        new Date(start.getTime() + 90 * DAY_IN_MS),
      );

      expect(requests).toHaveLength(2);
      expect(events).toHaveLength(1);
    });
  });

  describe('retrying transient failures', () => {
    function throttled(retryAfter?: string): Error {
      return Object.assign(new Error('too many requests'), {
        statusCode: 429,
        headers: retryAfter ? { 'retry-after': retryAfter } : {},
      });
    }

    it('retries after a throttled response and returns the events', async () => {
      const item = {
        start: { dateTime: '2026-03-02T10:00:00.0000000', timeZone: 'UTC' },
        end: { dateTime: '2026-03-02T11:00:00.0000000', timeZone: 'UTC' },
        showAs: 'busy',
        isAllDay: false,
        isCancelled: false,
      };
      responses = [throttled('0'), { value: [item] }];

      const events = await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

      expect(requests).toHaveLength(2);
      expect(events).toHaveLength(1);
    });

    it('gives up with a throttled error once the retries are exhausted', async () => {
      responses = Array.from({ length: 6 }, () => throttled('0'));

      await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toBeInstanceOf(
        MicrosoftThrottledError,
      );

      expect(requests).toHaveLength(4);
    });

    it('stops retrying once the wall-clock retry budget is spent', async () => {
      responses = Array.from({ length: 6 }, () => throttled('60'));

      let now = 1_000_000;
      jest.spyOn(Date, 'now').mockImplementation(() => now);
      jest
        .spyOn(service as unknown as { delay: (ms: number) => Promise<void> }, 'delay')
        .mockImplementation((ms: number) => {
          now += ms;
          return Promise.resolve();
        });

      await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toBeInstanceOf(
        MicrosoftThrottledError,
      );

      expect(requests).toHaveLength(2);
    });

    it('counts slow requests against the retry budget, not just the waiting time', async () => {
      responses = Array.from({ length: 6 }, () => throttled('0'));

      let now = 1_000_000;
      jest.spyOn(Date, 'now').mockImplementation(() => {
        now += 40_000;
        return now;
      });

      await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toBeInstanceOf(
        MicrosoftThrottledError,
      );

      expect(requests.length).toBeLessThan(4);
    });

    it('does not retry a permission error', async () => {
      responses = [Object.assign(new Error('forbidden'), { statusCode: 403 })];

      await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toThrow(
        'forbidden',
      );

      expect(requests).toHaveLength(1);
    });

    it('maps an expired token to a revoked connection error without retrying', async () => {
      responses = [Object.assign(new Error('unauthorized'), { statusCode: 401 })];

      await expect(service.getCalendarEvents('cal-1', 'ms-cal', start, end)).rejects.toBeInstanceOf(
        MicrosoftAuthRevokedError,
      );

      expect(requests).toHaveLength(1);
    });
  });
});

describe('MicrosoftGraphService source tagging', () => {
  it('uses the microsoft-calendar plugin id', () => {
    expect(PluginIdEnum.MICROSOFT_CALENDAR).toBe('microsoft-calendar');
  });
});

describe('MicrosoftGraphService.createEvent all-day payload', () => {
  let service: MicrosoftGraphService;
  let posted: Record<string, unknown>;

  beforeEach(() => {
    posted = {};

    jest.spyOn(Client, 'init').mockReturnValue({
      api: () => ({
        post: (body: Record<string, unknown>) => {
          posted = body;
          return Promise.resolve({ id: 'event-1' });
        },
      }),
    } as unknown as ReturnType<typeof Client.init>);

    const internalData = {
      getCalendarInternalData: jest.fn().mockResolvedValue({ msalCache: 'cache' }),
      updateCalendarInternalData: jest.fn().mockResolvedValue(undefined),
    } as unknown as PluginInternalDataService;

    const msal = {
      acquireTokenSilent: jest.fn().mockResolvedValue({ accessToken: 'token', cache: 'cache' }),
    } as unknown as MsalService;

    const calendarPlugins = {
      getPluginConfig: jest.fn().mockResolvedValue({ config: {} }),
    } as unknown as CalendarPluginsService;

    service = new MicrosoftGraphService(calendarPlugins, internalData, msal);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const eventData = {
    subject: 'All-day booking',
    start: new Date('2026-08-10T00:00:00Z'),
    end: new Date('2026-08-13T00:00:00Z'),
    timeZone: 'Europe/Berlin',
  };

  it('marks the event as all-day with midnight-anchored boundaries', async () => {
    await service.createEvent('cal-1', 'ms-cal', {
      ...eventData,
      allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
    });

    expect(posted.isAllDay).toBe(true);
    expect(posted.start).toEqual({ dateTime: '2026-08-10T00:00:00', timeZone: 'Europe/Berlin' });
    expect(posted.end).toEqual({ dateTime: '2026-08-13T00:00:00', timeZone: 'Europe/Berlin' });
  });

  it('passes the exclusive end date through without adjustment', async () => {
    await service.createEvent('cal-1', 'ms-cal', {
      ...eventData,
      allDay: { startDate: '2026-08-10', endDate: '2026-08-13' },
    });

    const end = posted.end as { dateTime: string };
    expect(end.dateTime.startsWith('2026-08-13')).toBe(true);
  });

  it('emits a timed event when no all-day interval is present', async () => {
    await service.createEvent('cal-1', 'ms-cal', eventData);

    expect(posted.isAllDay).toBe(false);
  });

  it('sends the transaction id so Graph deduplicates retried creates', async () => {
    await service.createEvent('cal-1', 'ms-cal', { ...eventData, transactionId: 'appointment-1' });

    expect(posted.transactionId).toBe('appointment-1');
  });
});

describe('MicrosoftGraphService.isConnected', () => {
  const buildService = (getCalendarInternalData: jest.Mock) =>
    new MicrosoftGraphService(
      {} as unknown as CalendarPluginsService,
      { getCalendarInternalData } as unknown as PluginInternalDataService,
      {} as unknown as MsalService,
    );

  it('reports connected when a cached credential exists', async () => {
    const service = buildService(jest.fn().mockResolvedValue({ msalCache: 'cache' }));

    await expect(service.isConnected('cal-1')).resolves.toBe(true);
  });

  it('reports disconnected when the plugin was never configured', async () => {
    const service = buildService(jest.fn().mockRejectedValue(new NotFoundException('missing')));

    await expect(service.isConnected('cal-1')).resolves.toBe(false);
  });

  it('reports disconnected when configuration exists without a credential', async () => {
    const service = buildService(jest.fn().mockResolvedValue({}));

    await expect(service.isConnected('cal-1')).resolves.toBe(false);
  });

  it('propagates infrastructure failures instead of reporting disconnected', async () => {
    const service = buildService(jest.fn().mockRejectedValue(new Error('database unavailable')));

    await expect(service.isConnected('cal-1')).rejects.toThrow('database unavailable');
  });
});
