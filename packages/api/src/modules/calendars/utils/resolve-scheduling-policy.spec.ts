import { createMockCalendar } from '../../../test/factories/calendar.factory';
import { createMockCalendarForm } from '../../../test/factories/calendar-form.factory';
import { resolveSchedulingPolicy } from './resolve-scheduling-policy';

describe('resolveSchedulingPolicy', () => {
  it('inherits every field from the calendar when calendarForm is null', () => {
    const calendar = createMockCalendar({
      bufferBeforeMin: 15,
      bufferAfterMin: 10,
      minBookingNoticeMin: 120,
      maxAdvanceBookingDays: 60,
      allowCancellation: false,
      cancellationCutoffMin: 240,
    });

    const policy = resolveSchedulingPolicy(calendar, null);

    expect(policy).toEqual({
      bufferBeforeMin: 15,
      bufferAfterMin: 10,
      minBookingNoticeMin: 120,
      maxAdvanceBookingDays: 60,
      allowCancellation: false,
      cancellationCutoffMin: 240,
    });
  });

  it('overrides every field when the calendarForm sets all of them', () => {
    const calendar = createMockCalendar({
      bufferBeforeMin: 15,
      bufferAfterMin: 10,
      minBookingNoticeMin: 120,
      maxAdvanceBookingDays: 60,
      allowCancellation: true,
      cancellationCutoffMin: 240,
    });
    const calendarForm = createMockCalendarForm({
      bufferBeforeMin: 5,
      bufferAfterMin: 5,
      minBookingNoticeMin: 30,
      maxAdvanceBookingDays: 14,
      allowCancellation: false,
      cancellationCutoffMin: 60,
    });

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    expect(policy).toEqual({
      bufferBeforeMin: 5,
      bufferAfterMin: 5,
      minBookingNoticeMin: 30,
      maxAdvanceBookingDays: 14,
      allowCancellation: false,
      cancellationCutoffMin: 60,
    });
  });

  it('merges per-field: set form fields override, null form fields inherit', () => {
    const calendar = createMockCalendar({
      bufferBeforeMin: 15,
      bufferAfterMin: 10,
      minBookingNoticeMin: 120,
      maxAdvanceBookingDays: 60,
      allowCancellation: true,
      cancellationCutoffMin: 240,
    });
    const calendarForm = createMockCalendarForm({
      bufferBeforeMin: 5,
      minBookingNoticeMin: 30,
    });

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    expect(policy).toEqual({
      bufferBeforeMin: 5,
      bufferAfterMin: 10,
      minBookingNoticeMin: 30,
      maxAdvanceBookingDays: 60,
      allowCancellation: true,
      cancellationCutoffMin: 240,
    });
  });

  it('resolves allowCancellation false on the form over true on the calendar', () => {
    const calendar = createMockCalendar({ allowCancellation: true });
    const calendarForm = createMockCalendarForm({ allowCancellation: false });

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    expect(policy.allowCancellation).toBe(false);
  });

  it('treats a form value of 0 as an explicit override, not an inherit', () => {
    const calendar = createMockCalendar({
      bufferBeforeMin: 30,
      cancellationCutoffMin: 120,
    });
    const calendarForm = createMockCalendarForm({
      bufferBeforeMin: 0,
      cancellationCutoffMin: 0,
    });

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    expect(policy.bufferBeforeMin).toBe(0);
    expect(policy.cancellationCutoffMin).toBe(0);
  });
});
