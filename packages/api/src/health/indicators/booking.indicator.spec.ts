import { ConfigService } from '@nestjs/config';
import { HealthIndicatorService } from '@nestjs/terminus';

import { BookingHealthIndicator } from './booking.indicator';

describe('BookingHealthIndicator', () => {
  let fetchMock: jest.SpyInstance;
  let indicator: BookingHealthIndicator;
  let bookingUrl: string | undefined;

  beforeEach(() => {
    bookingUrl = 'http://booking.test';
    fetchMock = jest.spyOn(global, 'fetch');
    const configService = {
      get: jest.fn(() => ({ API_BOOKING_URL: bookingUrl })),
    } as unknown as ConfigService;
    indicator = new BookingHealthIndicator(configService, new HealthIndicatorService());
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  const jsonResponse = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });

  it('probes the booking readiness endpoint and reports its checks when ready', async () => {
    const checks = { api: { status: 'ok' }, render: { status: 'ok' } };
    fetchMock.mockResolvedValue(jsonResponse(200, { status: 'ok', checks }));

    const result = await indicator.isReady('booking');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://booking.test/_health/readiness',
      expect.anything(),
    );
    expect(result).toEqual({ booking: { status: 'up', checks } });
  });

  it('reports down with the failing checks when booking pages do not render', async () => {
    const checks = {
      api: { status: 'ok' },
      render: { status: 'error', message: 'Page render returned HTTP 500' },
    };
    fetchMock.mockResolvedValue(jsonResponse(503, { status: 'degraded', checks }));

    const result = await indicator.isReady('booking');

    expect(result).toEqual({ booking: { status: 'down', message: 'HTTP 503', checks } });
  });

  it('reports down when the booking app is unreachable', async () => {
    fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED'));

    const result = await indicator.isReady('booking');

    expect(result).toEqual({ booking: { status: 'down', message: 'connect ECONNREFUSED' } });
  });

  it('probes only liveness for the api readiness check', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { status: 'ok' }));

    const result = await indicator.isAlive('booking');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://booking.test/_health/liveness',
      expect.anything(),
    );
    expect(result).toEqual({ booking: { status: 'up' } });
  });

  it('skips the check when no booking url is configured', async () => {
    bookingUrl = undefined;

    const result = await indicator.isReady('booking');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toEqual({ booking: { status: 'up', enabled: false } });
  });
});
