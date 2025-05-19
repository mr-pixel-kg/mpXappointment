import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeSegmentsService } from './time-segments.service';
import { TimeSegmentsController } from './time-segments.controller';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Appointment } from '@/module/appointments/entities/appointment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TimeSegment, Calendar, Appointment])],
  controllers: [TimeSegmentsController],
  providers: [TimeSegmentsService],
  exports: [TimeSegmentsService],
})
export class TimeSegmentsModule {}
