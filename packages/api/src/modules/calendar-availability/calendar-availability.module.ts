import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Appointment } from '../appointments/entities/appointment.entity';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { PluginsModule } from '../plugins/plugins.module';
import { CalendarAvailabilityController } from './calendar-availability.controller';
import { CalendarAvailabilityService } from './calendar-availability.service';
import { AvailabilityOverride } from './entities/availability-override.entity';
import { AvailabilitySchedule } from './entities/availability-schedule.entity';
import { AvailabilityComputationService } from './services/availability-computation.service';
import { AvailabilityOverrideService } from './services/availability-override.service';
import { AvailabilityScheduleService } from './services/availability-schedule.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AvailabilitySchedule,
      AvailabilityOverride,
      Appointment,
      Calendar,
      CalendarForm,
    ]),
    forwardRef(() => PluginsModule),
  ],
  controllers: [CalendarAvailabilityController],
  providers: [
    CalendarAvailabilityService,
    AvailabilityScheduleService,
    AvailabilityOverrideService,
    AvailabilityComputationService,
  ],
  exports: [CalendarAvailabilityService, TypeOrmModule],
})
export class CalendarAvailabilityModule {}
