import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarsModule } from '../calendars/calendars.module';
import { CalendarAvailabilityController } from './calendar-availability.controller';
import { CalendarAvailabilityService } from './calendar-availability.service';
import { CalendarAvailabilitySchedule } from './entities/calendar-availability-schedule.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarAvailabilitySchedule]),
    forwardRef(() => CalendarsModule),
  ],
  controllers: [CalendarAvailabilityController],
  providers: [CalendarAvailabilityService],
  exports: [CalendarAvailabilityService, TypeOrmModule],
})
export class CalendarAvailabilityModule {}
