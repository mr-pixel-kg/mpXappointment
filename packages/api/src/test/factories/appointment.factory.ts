import { AppointmentStatus } from '../../modules/appointments/enums/appointment-status.enum';
import { AppointmentTimeKind } from '../../modules/appointments/enums/appointment-time-kind.enum';
import type { Appointment } from '../../modules/appointments/entities/appointment.entity';
import { allDayInstants } from '../../modules/appointments/utils/all-day-interval';
import { createMockCalendar } from './calendar.factory';

let appointmentIdCounter = 0;

export const resetAppointmentFactory = () => {
  appointmentIdCounter = 0;
};

export const createMockAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  const id = overrides.id ?? `appointment-${++appointmentIdCounter}`;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const end = new Date(tomorrow.getTime() + 60 * 60 * 1000);

  const isAllDay =
    overrides.timeKind === AppointmentTimeKind.ALL_DAY ||
    Boolean(overrides.startDate ?? overrides.endDate);

  const calendar = overrides.calendar ?? createMockCalendar();

  const startDate = isAllDay
    ? (overrides.startDate ?? tomorrow.toISOString().substring(0, 10))
    : null;
  const endDate = isAllDay
    ? (overrides.endDate ??
      new Date(tomorrow.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10))
    : null;

  const instants =
    startDate && endDate
      ? allDayInstants({ startDate, endDate }, calendar.timezone ?? 'UTC')
      : { start: tomorrow, end };

  return {
    id,
    start: overrides.start ?? instants.start,
    end: overrides.end ?? instants.end,
    timeKind: isAllDay ? AppointmentTimeKind.ALL_DAY : AppointmentTimeKind.TIMED,
    startDate,
    endDate,
    calendar,
    status: overrides.status ?? AppointmentStatus.PENDING,
    formSubmission: 'formSubmission' in overrides ? overrides.formSubmission : null,
    attendeeInfo: overrides.attendeeInfo ?? {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    },
    cancellationReason: 'cancellationReason' in overrides ? overrides.cancellationReason : null,
    cancelledAt: 'cancelledAt' in overrides ? overrides.cancelledAt : null,
    confirmedAt: 'confirmedAt' in overrides ? overrides.confirmedAt : null,
    group: overrides.group ?? null,
    groupRole: overrides.groupRole ?? null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as Appointment;
};

export const createPendingAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  return createMockAppointment({
    status: AppointmentStatus.PENDING,
    ...overrides,
  });
};

export const createConfirmedAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  return createMockAppointment({
    status: AppointmentStatus.CONFIRMED,
    confirmedAt: new Date(),
    ...overrides,
  });
};

export const createAllDayAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  return createMockAppointment({
    timeKind: AppointmentTimeKind.ALL_DAY,
    ...overrides,
  });
};

export const createCancelledAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  return createMockAppointment({
    status: AppointmentStatus.CANCELLED,
    cancelledAt: new Date(),
    cancellationReason: 'Cancelled by user',
    ...overrides,
  });
};
