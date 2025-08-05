import { Module, forwardRef } from '@nestjs/common';
import { TimeSegmentsController } from './time-segments.controller';
import { TimeSegmentsService } from './time-segments.service';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { PluginsModule } from '@/plugins/plugins.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TimeSegment, Calendar, Appointment]),
    forwardRef(() => PluginsModule),
  ],
  controllers: [TimeSegmentsController],
  providers: [TimeSegmentsService],
  exports: [TimeSegmentsService],
})
export class TimeSegmentsModule {}
