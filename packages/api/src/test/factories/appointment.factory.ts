import { AppointmentStatus } from '../../modules/appointments/enums/appointment-status.enum';
import type { Appointment } from '../../modules/appointments/entities/appointment.entity';
import { createMockCalendar } from './calendar.factory';

let appointmentIdCounter = 0;

export const resetAppointmentFactory = () => {
  appointmentIdCounter = 0;
};

export const createMockAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  const id = overrides.id ?? `appointment-${++appointmentIdCounter}`;
  const now = new Date();
  const start = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return {
    id,
    start: overrides.start ?? start,
    end: overrides.end ?? end,
    calendar: overrides.calendar ?? createMockCalendar(),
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

export const createCancelledAppointment = (overrides: Partial<Appointment> = {}): Appointment => {
  return createMockAppointment({
    status: AppointmentStatus.CANCELLED,
    cancelledAt: new Date(),
    cancellationReason: 'Cancelled by user',
    ...overrides,
  });
};
