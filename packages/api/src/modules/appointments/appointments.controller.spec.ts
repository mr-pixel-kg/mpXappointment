import type { Appointment } from './entities/appointment.entity';
import { AppointmentTimeKind } from './enums/appointment-time-kind.enum';
import { AppointmentsController } from './appointments.controller';
import type { AppointmentsService } from './appointments.service';

describe('AppointmentsController all-day response mapping', () => {
  const buildAppointment = (overrides: Partial<Appointment>): Appointment =>
    ({
      id: 'appt-1',
      calendar: { id: 'cal-1' },
      start: new Date('2026-08-10T00:00:00Z'),
      end: new Date('2026-08-13T00:00:00Z'),
      timeKind: AppointmentTimeKind.TIMED,
      startDate: null,
      endDate: null,
      status: 'confirmed',
      attendeeInfo: { firstName: 'Ada' },
      formSubmission: null,
      cancellationReason: null,
      confirmedAt: null,
      cancelledAt: null,
      createdAt: new Date('2026-08-01T00:00:00Z'),
      updatedAt: new Date('2026-08-01T00:00:00Z'),
      ...overrides,
    }) as unknown as Appointment;

  const map = (appointment: Appointment) => {
    const controller = new AppointmentsController({} as AppointmentsService);
    return (
      controller as unknown as { toResponse: (a: Appointment) => Record<string, unknown> }
    ).toResponse(appointment);
  };

  it('exposes the all-day discriminator and both dates', () => {
    const dto = map(
      buildAppointment({
        timeKind: AppointmentTimeKind.ALL_DAY,
        startDate: '2026-08-10',
        endDate: '2026-08-13',
      }),
    );

    expect(dto.timeKind).toBe(AppointmentTimeKind.ALL_DAY);
    expect(dto.startDate).toBe('2026-08-10');
    expect(dto.endDate).toBe('2026-08-13');
  });

  it('keeps start and end populated for all-day so sorting still works', () => {
    const dto = map(
      buildAppointment({
        timeKind: AppointmentTimeKind.ALL_DAY,
        startDate: '2026-08-10',
        endDate: '2026-08-13',
      }),
    );

    expect(dto.start).toEqual(new Date('2026-08-10T00:00:00Z'));
    expect(dto.end).toEqual(new Date('2026-08-13T00:00:00Z'));
  });

  it('exposes null dates and the timed discriminator for timed appointments', () => {
    const dto = map(buildAppointment({}));

    expect(dto.timeKind).toBe(AppointmentTimeKind.TIMED);
    expect(dto.startDate).toBeNull();
    expect(dto.endDate).toBeNull();
  });
});
