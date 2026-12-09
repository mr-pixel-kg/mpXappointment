import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppointmentsModule } from '../appointments/appointments.module';
import { BookingLinkPresetsModule } from '../booking-link-presets/booking-link-presets.module';
import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { FormsModule } from '../forms/forms.module';
import { TagsModule } from '../tags/tags.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { RedirectsModule } from '../redirects/redirects.module';
import { CalendarFormsService } from './calendar-forms.service';
import { CalendarMembersService } from './calendar-members.service';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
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
    forwardRef(() => OrganizationsModule),
    forwardRef(() => TagsModule),
    forwardRef(() => BookingLinkPresetsModule),
    RedirectsModule,
  ],
  controllers: [CalendarsController, PublicBookingController],
  providers: [CalendarsService, CalendarMembersService, CalendarFormsService],
  exports: [CalendarsService, CalendarMembersService, CalendarFormsService, TypeOrmModule],
})
export class CalendarsModule {}
