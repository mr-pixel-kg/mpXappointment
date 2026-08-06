import { Logger } from '@nestjs/common';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

import { Client } from '@microsoft/microsoft-graph-client';

import { PluginIdEnum } from '../../../constants/plugin.constants';
import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import { MsalService } from './msal.service';
import { MicrosoftGraphService } from './microsoft-graph.service';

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
      get: () => Promise.resolve(responses.shift() ?? { value: [] }),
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

  it('stops paging at the safety limit instead of looping forever', async () => {
    responses = Array.from({ length: 50 }, () => ({
      value: [],
      '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next-page',
    }));

    await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(requests).toHaveLength(20);
  });

  it('selects only the fields needed for availability', async () => {
    await service.getCalendarEvents('cal-1', 'ms-cal', start, end);

    expect(requests[0].select).toBe('start,end,showAs,isAllDay,isCancelled');
    expect(requests[0].top).toBe(200);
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
});
