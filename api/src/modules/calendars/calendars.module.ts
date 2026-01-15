import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppointmentsModule } from '../appointments/appointments.module';
import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { FormsModule } from '../forms/forms.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { CalendarFormsService } from './calendar-forms.service';
import { CalendarMembersService } from './calendar-members.service';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { PublicAvailabilityService } from './public-availability.service';
import { PublicBookingController } from './public-booking.controller';
import { Calendar } from './entities/calendar.entity';
import { CalendarForm } from './entities/calendar-form.entity';
import { CalendarMember } from './entities/calendar-member.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Calendar, CalendarMember, CalendarForm]),
    forwardRef(() => MembershipsModule),
    forwardRef(() => FormsModule),
    forwardRef(() => AppointmentsModule),
    forwardRef(() => CalendarAvailabilityModule),
  ],
  controllers: [CalendarsController, PublicBookingController],
  providers: [
    CalendarsService,
    CalendarMembersService,
    CalendarFormsService,
    PublicAvailabilityService,
  ],
  exports: [
    CalendarsService,
    CalendarMembersService,
    CalendarFormsService,
    PublicAvailabilityService,
    TypeOrmModule,
  ],
})
export class CalendarsModule {}
