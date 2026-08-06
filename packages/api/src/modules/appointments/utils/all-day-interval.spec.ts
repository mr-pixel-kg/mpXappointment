import { AppointmentTimeKind } from '../enums/appointment-time-kind.enum';
import {
  allDayDayCount,
  allDayInclusiveLastDate,
  allDayIntervalFromInstants,
  allDayInstants,
  resolveAppointmentAllDay,
  toCalendarDate,
} from './all-day-interval';

const ORIGINAL_TZ = process.env.TZ;

const SERVER_TIMEZONES = [
  'UTC',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
  'Pacific/Auckland',
  'Asia/Kolkata',
];

describe('all-day-interval', () => {
  afterEach(() => {
    process.env.TZ = ORIGINAL_TZ;
  });

  describe('resolveAppointmentAllDay', () => {
    it('returns the interval for an all-day appointment', () => {
      expect(
        resolveAppointmentAllDay({
          timeKind: AppointmentTimeKind.ALL_DAY,
          startDate: '2030-06-17',
          endDate: '2030-06-20',
        }),
      ).toEqual({ startDate: '2030-06-17', endDate: '2030-06-20' });
    });

    it('returns undefined for a timed appointment', () => {
      expect(
        resolveAppointmentAllDay({
          timeKind: AppointmentTimeKind.TIMED,
          startDate: null,
          endDate: null,
        }),
      ).toBeUndefined();
    });

    it('returns undefined when a date is missing', () => {
      expect(
        resolveAppointmentAllDay({
          timeKind: AppointmentTimeKind.ALL_DAY,
          startDate: '2030-06-17',
          endDate: null,
        }),
      ).toBeUndefined();
    });
  });

  describe.each(SERVER_TIMEZONES)('server timezone %s', (timezone) => {
    beforeEach(() => {
      process.env.TZ = timezone;
    });

    it('derives an exclusive end date from midnight-bounded instants', () => {
      const interval = allDayIntervalFromInstants(
        new Date('2025-03-09T23:00:00Z'),
        new Date('2025-03-10T23:00:00Z'),
        'Europe/Berlin',
      );

      expect(interval).toEqual({ startDate: '2025-03-10', endDate: '2025-03-11' });
    });

    it('never produces an interval the database CHECK constraint would reject', () => {
      const interval = allDayIntervalFromInstants(
        new Date('2025-03-09T23:00:00Z'),
        new Date('2025-03-10T23:00:00Z'),
        'Europe/Berlin',
      );

      expect(interval.endDate > interval.startDate).toBe(true);
    });

    it('resolves the inclusive last date from the exclusive end date', () => {
      expect(allDayInclusiveLastDate({ startDate: '2025-12-25', endDate: '2025-12-26' })).toBe(
        '2025-12-25',
      );
    });

    it('resolves the inclusive last date across a month boundary', () => {
      expect(allDayInclusiveLastDate({ startDate: '2026-01-30', endDate: '2026-02-01' })).toBe(
        '2026-01-31',
      );
    });

    it('counts the days covered by an exclusive interval', () => {
      expect(allDayDayCount({ startDate: '2026-06-15', endDate: '2026-06-18' })).toBe(3);
    });

    it('counts a single-day interval as one day', () => {
      expect(allDayDayCount({ startDate: '2026-06-15', endDate: '2026-06-16' })).toBe(1);
    });

    it('counts days across a DST transition', () => {
      expect(allDayDayCount({ startDate: '2026-03-28', endDate: '2026-03-30' })).toBe(2);
    });
  });

  describe('allDayInstants', () => {
    it('anchors the interval to midnight in the calendar timezone', () => {
      const { start, end } = allDayInstants(
        { startDate: '2030-06-17', endDate: '2030-06-20' },
        'Europe/Berlin',
      );

      expect(start.toISOString()).toBe('2030-06-16T22:00:00.000Z');
      expect(end.toISOString()).toBe('2030-06-19T22:00:00.000Z');
    });

    it('round-trips through toCalendarDate', () => {
      const { start } = allDayInstants(
        { startDate: '2030-06-17', endDate: '2030-06-20' },
        'Europe/Berlin',
      );

      expect(toCalendarDate(start, 'Europe/Berlin')).toBe('2030-06-17');
    });
  });
});
