import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { PluginsModule } from '@/plugins/plugins.module';
import { MailModule } from '@/mail/mail.module';
import { FormDataUtil } from '@/common/utils/form-data.util';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment, Calendar, TimeSegment]),
    PluginsModule,
    MailModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, FormDataUtil],
})
export class AppointmentsModule {}
