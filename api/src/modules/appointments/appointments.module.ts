import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { AppointmentPluginSyncService } from './services/appointment-plugin-sync.service';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { AppointmentConfirmationToken } from '@/modules/appointments/entities/appointment-confirmation-token.entity';
import { AppointmentCancellationToken } from '@/modules/appointments/entities/appointment-cancellation-token.entity';
import { AppointmentBookingMetadata } from '@/modules/appointments/entities/appointment-booking-metadata.entity';
import { AppointmentPluginSync } from '@/modules/appointments/entities/appointment-plugin-sync.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { FormsModule } from '@/modules/forms/forms.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      AppointmentConfirmationToken,
      AppointmentCancellationToken,
      AppointmentBookingMetadata,
      AppointmentPluginSync,
      Calendar,
      TimeSegment,
      Contributor,
      Membership,
    ]),
    FormsModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AppointmentPluginSyncService],
  exports: [AppointmentsService, AppointmentPluginSyncService],
})
export class AppointmentsModule {}
