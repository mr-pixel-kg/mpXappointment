import { PluginIdEnum } from '../../../constants/plugin.constants';
import type {
  AvailableWindow,
  BusySlot,
} from '../../../infrastructure/interfaces/data-provider.interface';
import type {
  MicrosoftBusyFilterOptions,
  MicrosoftCalendarEvent,
  MicrosoftShowAsStatus,
} from '../types/microsoft-calendar.types';

const MINUTE_IN_MS = 60_000;

function isUsableRange(start: Date, end: Date): boolean {
  return !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start;
}

function isBlockingStatus(
  showAs: MicrosoftShowAsStatus,
  options: MicrosoftBusyFilterOptions,
): boolean {
  switch (showAs) {
    case 'busy':
      return options.blockBusy !== false;
    case 'tentative':
      return options.blockTentative !== false;
    case 'oof':
      return options.blockOutOfOffice !== false;
    case 'workingElsewhere':
      return options.blockWorkingElsewhere !== false;
    case 'free':
      return options.freeAddsAvailability !== true && options.blockFree === true;
    default:
      return false;
  }
}

export function isBlockingEvent(
  event: MicrosoftCalendarEvent,
  options: MicrosoftBusyFilterOptions,
): boolean {
  if (!isUsableRange(event.start, event.end)) {
    return false;
  }

  if (event.isCancelled && options.blockCancelledEvents !== true) {
    return false;
  }

  if (event.isAllDay && options.blockAllDayEvents !== true) {
    return false;
  }

  return isBlockingStatus(event.showAs, options);
}

export function toBusySlots(
  events: MicrosoftCalendarEvent[],
  options: MicrosoftBusyFilterOptions,
): BusySlot[] {
  const bufferMs = Math.max(0, options.busyBufferMinutes ?? 0) * MINUTE_IN_MS;

  return events
    .filter((event) => isBlockingEvent(event, options))
    .map((event) => ({
      start: new Date(event.start.getTime() - bufferMs),
      end: new Date(event.end.getTime() + bufferMs),
      source: PluginIdEnum.MICROSOFT_CALENDAR,
    }));
}

export function isAvailabilityEvent(
  event: MicrosoftCalendarEvent,
  options: MicrosoftBusyFilterOptions,
): boolean {
  if (options.freeAddsAvailability !== true) {
    return false;
  }

  if (!isUsableRange(event.start, event.end)) {
    return false;
  }

  if (event.isCancelled) {
    return false;
  }

  if (event.isAllDay && options.freeAvailabilityIncludesAllDay === false) {
    return false;
  }

  return event.showAs === 'free';
}

export function toAvailableWindows(
  events: MicrosoftCalendarEvent[],
  options: MicrosoftBusyFilterOptions,
): AvailableWindow[] {
  return events
    .filter((event) => isAvailabilityEvent(event, options))
    .map((event) => ({
      start: new Date(event.start.getTime()),
      end: new Date(event.end.getTime()),
      source: PluginIdEnum.MICROSOFT_CALENDAR,
    }));
}
