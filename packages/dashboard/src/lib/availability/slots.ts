import type { CreateScheduleDto, DayOfWeek } from '@/types';

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface TimeSlot {
  id: string;
  start: string;
  end: string;
}

export interface DaySchedule {
  enabled: boolean;
  slots: TimeSlot[];
}

export const DAY_KEYS: DayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const WEEKDAY_KEYS: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function addHour(time: string): string {
  const parts = time.split(':').map(Number);
  const hours = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  const newHours = Math.min(hours + 1, 23);
  return `${newHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

export function createEmptySchedule(): Record<DayKey, DaySchedule> {
  return {
    monday: { enabled: false, slots: [] },
    tuesday: { enabled: false, slots: [] },
    wednesday: { enabled: false, slots: [] },
    thursday: { enabled: false, slots: [] },
    friday: { enabled: false, slots: [] },
    saturday: { enabled: false, slots: [] },
    sunday: { enabled: false, slots: [] },
  };
}

export function cloneSchedule(src: Record<DayKey, DaySchedule>): Record<DayKey, DaySchedule> {
  const result = createEmptySchedule();
  for (const day of DAY_KEYS) {
    result[day] = {
      enabled: src[day].enabled,
      slots: src[day].slots.map((slot) => ({ ...slot })),
    };
  }
  return result;
}

export function createDefaultSlot(afterTime?: string): TimeSlot {
  const start = afterTime ?? '09:00';
  return {
    id: generateId(),
    start,
    end: addHour(start),
  };
}

export function isSlotValid(slot: TimeSlot): boolean {
  return Boolean(slot.start && slot.end && slot.start < slot.end);
}

export function getOverlappingSlotIds(slots: TimeSlot[]): Set<string> {
  const overlapping = new Set<string>();
  const valid = slots.filter(isSlotValid);
  const sorted = [...valid].sort((a, b) => a.start.localeCompare(b.start));

  const first = sorted[0];
  if (!first) return overlapping;

  let maxEnd = first.end;
  let maxEndOwner = first;
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    if (!current) continue;
    if (current.start < maxEnd) {
      overlapping.add(maxEndOwner.id);
      overlapping.add(current.id);
    }
    if (current.end > maxEnd) {
      maxEnd = current.end;
      maxEndOwner = current;
    }
  }

  return overlapping;
}

export function hasDayErrors(day: DaySchedule): boolean {
  if (!day.enabled) return false;
  if (day.slots.length === 0) return true;
  if (day.slots.some((slot) => !isSlotValid(slot))) return true;
  if (getOverlappingSlotIds(day.slots).size > 0) return true;
  return false;
}

export function hasScheduleErrors(schedule: Record<DayKey, DaySchedule>): boolean {
  return DAY_KEYS.some((day) => hasDayErrors(schedule[day]));
}

export function scheduleToDtos(schedule: Record<DayKey, DaySchedule>): CreateScheduleDto[] {
  const dtos: CreateScheduleDto[] = [];
  for (const day of DAY_KEYS) {
    const daySchedule = schedule[day];
    if (!daySchedule.enabled) continue;
    for (const slot of daySchedule.slots) {
      dtos.push({
        dayOfWeek: day as DayOfWeek,
        startTime: slot.start,
        endTime: slot.end,
      });
    }
  }
  return dtos;
}
