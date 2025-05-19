import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Appointment } from '@/module/appointments/entities/appointment.entity';
import { TimeSegment } from '@/module/time-segments/entities/time-segment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Appointment, Calendar, TimeSegment])],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
