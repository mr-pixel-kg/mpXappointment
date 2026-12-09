import type { EntityManager } from 'typeorm';

import { BookingLockService } from './booking-lock.service';

describe('BookingLockService', () => {
  it('takes one advisory lock per distinct calendar in sorted order', async () => {
    const query = jest.fn().mockResolvedValue([]);
    const manager = { query } as unknown as EntityManager;

    await new BookingLockService().lockCalendars(manager, ['c-3', 'c-1', 'c-3', 'c-2']);

    expect(query.mock.calls.map((call) => call[1][0])).toEqual(['cal:c-1', 'cal:c-2', 'cal:c-3']);
    expect(query.mock.calls[0][0]).toContain('pg_advisory_xact_lock');
  });

  it('does nothing without calendars', async () => {
    const query = jest.fn();

    await new BookingLockService().lockCalendars({ query } as unknown as EntityManager, []);

    expect(query).not.toHaveBeenCalled();
  });
});
