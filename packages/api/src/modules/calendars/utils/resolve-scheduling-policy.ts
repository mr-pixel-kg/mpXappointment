import { Calendar } from '../entities/calendar.entity';
import { CalendarForm } from '../entities/calendar-form.entity';

export interface ResolvedSchedulingPolicy {
  bufferBeforeMin: number;
  bufferAfterMin: number;
  minBookingNoticeMin: number;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean;
  cancellationCutoffMin: number | null;
}

export function resolveSchedulingPolicy(
  calendar: Calendar,
  calendarForm: CalendarForm | null,
): ResolvedSchedulingPolicy {
  return {
    bufferBeforeMin: calendarForm?.bufferBeforeMin ?? calendar.bufferBeforeMin,
    bufferAfterMin: calendarForm?.bufferAfterMin ?? calendar.bufferAfterMin,
    minBookingNoticeMin: calendarForm?.minBookingNoticeMin ?? calendar.minBookingNoticeMin,
    maxAdvanceBookingDays: calendarForm?.maxAdvanceBookingDays ?? calendar.maxAdvanceBookingDays,
    allowCancellation: calendarForm?.allowCancellation ?? calendar.allowCancellation,
    cancellationCutoffMin: calendarForm?.cancellationCutoffMin ?? calendar.cancellationCutoffMin,
  };
}
