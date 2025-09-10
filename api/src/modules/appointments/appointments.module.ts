import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { PluginsModule } from '@/plugins/plugins.module';
import { MailModule } from '@/mail/mail.module';
import { FormsModule } from '@/modules/forms/forms.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment, Calendar, TimeSegment]),
    PluginsModule,
    MailModule,
    FormsModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
