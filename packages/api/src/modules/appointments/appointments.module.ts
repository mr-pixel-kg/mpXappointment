import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { CalendarsModule } from '../calendars/calendars.module';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { PluginsModule } from '../plugins/plugins.module';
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
      FormSubmission,
      BookingInstance,
    ]),
    forwardRef(() => CalendarAvailabilityModule),
    forwardRef(() => CalendarsModule),
    forwardRef(() => PluginsModule),
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService, TypeOrmModule],
})
export class AppointmentsModule {}
