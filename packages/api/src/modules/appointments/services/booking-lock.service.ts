import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

@Injectable()
export class BookingLockService {
  async lockCalendars(manager: EntityManager, calendarIds: string[]): Promise<void> {
    const ordered = [...new Set(calendarIds)].sort();

    for (const calendarId of ordered) {
      await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
        `cal:${calendarId}`,
      ]);
    }
  }
}
