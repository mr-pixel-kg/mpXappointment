import { Module, forwardRef } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { AppointmentPluginSyncService } from './services/appointment-plugin-sync.service';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { AppointmentPluginSync } from '@/modules/appointments/entities/appointment-plugin-sync.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { PluginsModule } from '@/plugins/plugins.module';
import { MailModule } from '@/mail/mail.module';
import { FormsModule } from '@/modules/forms/forms.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      AppointmentPluginSync,
      Calendar,
      TimeSegment,
      Contributor,
      Membership,
    ]),
    forwardRef(() => PluginsModule),
    MailModule,
    FormsModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AppointmentPluginSyncService],
  exports: [AppointmentsService, AppointmentPluginSyncService],
})
export class AppointmentsModule {}
