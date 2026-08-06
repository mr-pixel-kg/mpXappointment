import type {
  MicrosoftBusyFilterOptions,
  MicrosoftCalendarEvent,
  MicrosoftShowAsStatus,
} from '../types/microsoft-calendar.types';
import { toAvailableWindows, toBusySlots } from './busy-slot-filter';

function event(
  showAs: MicrosoftShowAsStatus,
  overrides: Partial<MicrosoftCalendarEvent> = {},
): MicrosoftCalendarEvent {
  return {
    start: new Date('2026-03-02T10:00:00Z'),
    end: new Date('2026-03-02T11:00:00Z'),
    showAs,
    isAllDay: false,
    isCancelled: false,
    ...overrides,
  };
}

describe('toBusySlots', () => {
  const defaults: MicrosoftBusyFilterOptions = {};

  it('blocks busy, tentative, out-of-office and working elsewhere by default', () => {
    const events = [event('busy'), event('tentative'), event('oof'), event('workingElsewhere')];

    expect(toBusySlots(events, defaults)).toHaveLength(4);
  });

  it('does not block free or unknown by default', () => {
    const events = [event('free'), event('unknown')];

    expect(toBusySlots(events, defaults)).toHaveLength(0);
  });

  it('allows disabling working elsewhere blocking', () => {
    expect(toBusySlots([event('workingElsewhere')], { blockWorkingElsewhere: false })).toHaveLength(
      0,
    );
  });

  it('blocks free events when explicitly enabled', () => {
    expect(toBusySlots([event('free')], { blockFree: true })).toHaveLength(1);
  });

  it('blocks working elsewhere events when explicitly enabled', () => {
    expect(toBusySlots([event('workingElsewhere')], { blockWorkingElsewhere: true })).toHaveLength(
      1,
    );
  });

  it('never blocks unknown events even when every toggle is on', () => {
    const options: MicrosoftBusyFilterOptions = {
      blockBusy: true,
      blockTentative: true,
      blockOutOfOffice: true,
      blockWorkingElsewhere: true,
      blockFree: true,
      blockAllDayEvents: true,
      blockCancelledEvents: true,
    };

    expect(toBusySlots([event('unknown')], options)).toHaveLength(0);
  });

  it('allows disabling busy blocking', () => {
    expect(toBusySlots([event('busy')], { blockBusy: false })).toHaveLength(0);
  });

  it('allows disabling tentative blocking', () => {
    expect(toBusySlots([event('tentative')], { blockTentative: false })).toHaveLength(0);
  });

  it('allows disabling out-of-office blocking', () => {
    expect(toBusySlots([event('oof')], { blockOutOfOffice: false })).toHaveLength(0);
  });

  it('ignores all-day events by default', () => {
    expect(toBusySlots([event('busy', { isAllDay: true })], defaults)).toHaveLength(0);
  });

  it('blocks all-day events when enabled', () => {
    expect(
      toBusySlots([event('busy', { isAllDay: true })], { blockAllDayEvents: true }),
    ).toHaveLength(1);
  });

  it('ignores cancelled events by default', () => {
    expect(toBusySlots([event('busy', { isCancelled: true })], defaults)).toHaveLength(0);
  });

  it('blocks cancelled events when enabled', () => {
    expect(
      toBusySlots([event('busy', { isCancelled: true })], { blockCancelledEvents: true }),
    ).toHaveLength(1);
  });

  it('keeps cancelled events excluded even when all-day blocking is on', () => {
    const events = [event('busy', { isCancelled: true, isAllDay: true })];

    expect(toBusySlots(events, { blockAllDayEvents: true })).toHaveLength(0);
  });

  it('expands slots by the configured buffer on both sides', () => {
    const [slot] = toBusySlots([event('busy')], { busyBufferMinutes: 15 });

    expect(slot.start.toISOString()).toBe('2026-03-02T09:45:00.000Z');
    expect(slot.end.toISOString()).toBe('2026-03-02T11:15:00.000Z');
  });

  it('does not shrink slots for a negative buffer', () => {
    const [slot] = toBusySlots([event('busy')], { busyBufferMinutes: -30 });

    expect(slot.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
    expect(slot.end.toISOString()).toBe('2026-03-02T11:00:00.000Z');
  });

  it('drops events with an unparseable start or end date', () => {
    const events = [
      event('busy', { start: new Date('nonsense') }),
      event('busy', { end: new Date('nonsense') }),
    ];

    expect(toBusySlots(events, defaults)).toHaveLength(0);
  });

  it('drops zero-length and inverted events', () => {
    const events = [
      event('busy', { end: new Date('2026-03-02T10:00:00Z') }),
      event('busy', {
        start: new Date('2026-03-02T12:00:00Z'),
        end: new Date('2026-03-02T11:00:00Z'),
      }),
    ];

    expect(toBusySlots(events, defaults)).toHaveLength(0);
  });

  it('never emits a slot containing an invalid date', () => {
    const events = [event('busy', { start: new Date('nonsense') }), event('busy')];
    const slots = toBusySlots(events, { busyBufferMinutes: 10 });

    expect(slots).toHaveLength(1);
    for (const slot of slots) {
      expect(Number.isNaN(slot.start.getTime())).toBe(false);
      expect(Number.isNaN(slot.end.getTime())).toBe(false);
    }
  });

  describe('backward compatibility with stored configs that predate these settings', () => {
    const LEGACY_NON_BLOCKING = new Set(['free', 'unknown']);
    const ALL_STATUSES: MicrosoftShowAsStatus[] = [
      'busy',
      'tentative',
      'oof',
      'workingElsewhere',
      'free',
      'unknown',
    ];

    it('matches legacy blocking for timed, non-cancelled events with no stored settings', () => {
      for (const showAs of ALL_STATUSES) {
        const legacyBlocks = !LEGACY_NON_BLOCKING.has(showAs);
        const nowBlocks = toBusySlots([event(showAs)], {}).length === 1;

        expect({ showAs, nowBlocks }).toEqual({ showAs, nowBlocks: legacyBlocks });
      }
    });

    it('treats an undefined config object the same as an empty one', () => {
      const undefinedish = {
        blockBusy: undefined,
        blockTentative: undefined,
        blockOutOfOffice: undefined,
        blockFree: undefined,
        blockAllDayEvents: undefined,
        blockCancelledEvents: undefined,
        busyBufferMinutes: undefined,
      } as MicrosoftBusyFilterOptions;

      expect(toBusySlots([event('busy')], undefinedish)).toHaveLength(1);
      expect(toBusySlots([event('tentative')], undefinedish)).toHaveLength(1);
      expect(toBusySlots([event('oof')], undefinedish)).toHaveLength(1);
      expect(toBusySlots([event('free')], undefinedish)).toHaveLength(0);
    });

    it('applies no buffer when busyBufferMinutes is absent', () => {
      const [slot] = toBusySlots([event('busy')], {});

      expect(slot.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
      expect(slot.end.toISOString()).toBe('2026-03-02T11:00:00.000Z');
    });
  });

  it('tags slots with the microsoft-calendar source', () => {
    const [slot] = toBusySlots([event('busy')], defaults);

    expect(slot.source).toBe('microsoft-calendar');
  });
});

describe('toAvailableWindows', () => {
  const enabled: MicrosoftBusyFilterOptions = { freeAddsAvailability: true };

  it('returns nothing when the feature is disabled', () => {
    expect(toAvailableWindows([event('free')], {})).toHaveLength(0);
    expect(toAvailableWindows([event('free')], { freeAddsAvailability: false })).toHaveLength(0);
  });

  it('turns free events into available windows when enabled', () => {
    const [window] = toAvailableWindows([event('free')], enabled);

    expect(window.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-03-02T11:00:00.000Z');
    expect(window.source).toBe('microsoft-calendar');
  });

  it('ignores every status other than free', () => {
    const events = [event('busy'), event('tentative'), event('oof'), event('workingElsewhere')];

    expect(toAvailableWindows(events, enabled)).toHaveLength(0);
  });

  it('ignores unknown status events', () => {
    expect(toAvailableWindows([event('unknown')], enabled)).toHaveLength(0);
  });

  it('includes all-day free events by default', () => {
    expect(toAvailableWindows([event('free', { isAllDay: true })], enabled)).toHaveLength(1);
  });

  it('excludes all-day free events when freeAvailabilityIncludesAllDay is false', () => {
    const options = { ...enabled, freeAvailabilityIncludesAllDay: false };

    expect(toAvailableWindows([event('free', { isAllDay: true })], options)).toHaveLength(0);
    expect(toAvailableWindows([event('free')], options)).toHaveLength(1);
  });

  it('ignores cancelled free events', () => {
    expect(toAvailableWindows([event('free', { isCancelled: true })], enabled)).toHaveLength(0);
  });

  it('ignores unusable ranges', () => {
    const inverted = event('free', {
      start: new Date('2026-03-02T11:00:00Z'),
      end: new Date('2026-03-02T10:00:00Z'),
    });
    const invalid = event('free', { start: new Date('nope'), end: new Date('nope') });

    expect(toAvailableWindows([inverted, invalid], enabled)).toHaveLength(0);
  });

  it('never applies busyBufferMinutes to available windows', () => {
    const [window] = toAvailableWindows([event('free')], {
      ...enabled,
      busyBufferMinutes: 30,
    });

    expect(window.start.toISOString()).toBe('2026-03-02T10:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-03-02T11:00:00.000Z');
  });

  it('stops free events from blocking when they add availability instead', () => {
    const contradictory: MicrosoftBusyFilterOptions = {
      freeAddsAvailability: true,
      blockFree: true,
    };

    expect(toBusySlots([event('free')], contradictory)).toHaveLength(0);
    expect(toAvailableWindows([event('free')], contradictory)).toHaveLength(1);
  });

  it('leaves blockFree behaviour untouched when the feature is off', () => {
    expect(toBusySlots([event('free')], { blockFree: true })).toHaveLength(1);
  });

  describe('backward compatibility with stored configs that predate these settings', () => {
    it('does not add availability for configs without the new fields', () => {
      const legacy = {
        blockBusy: true,
        blockFree: false,
        busyBufferMinutes: 0,
      } as MicrosoftBusyFilterOptions;

      expect(toAvailableWindows([event('free')], legacy)).toHaveLength(0);
      expect(toBusySlots([event('busy')], legacy)).toHaveLength(1);
    });

    it('treats an explicitly undefined freeAddsAvailability as disabled', () => {
      const undefinedish = {
        freeAddsAvailability: undefined,
        freeAvailabilityIncludesAllDay: undefined,
      } as MicrosoftBusyFilterOptions;

      expect(toAvailableWindows([event('free')], undefinedish)).toHaveLength(0);
    });
  });
});
