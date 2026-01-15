import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { CalendarAvailabilitySchedule } from '../calendar-availability/entities/calendar-availability-schedule.entity';
import { CalendarsModule } from '../calendars/calendars.module';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { Appointment } from './entities/appointment.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      AppointmentConfirmationToken,
      AppointmentCancellationToken,
      CalendarAvailabilitySchedule,
      FormSubmission,
    ]),
    forwardRef(() => CalendarAvailabilityModule),
    forwardRef(() => CalendarsModule),
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService, TypeOrmModule],
})
export class AppointmentsModule {}
