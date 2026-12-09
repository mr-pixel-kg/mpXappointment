import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppointmentsModule } from '../appointments/appointments.module';
import { CalendarAvailabilityModule } from '../calendar-availability/calendar-availability.module';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { CalendarMember } from '../calendars/entities/calendar-member.entity';
import { FormsModule } from '../forms/forms.module';
import { Membership } from '../memberships/entities/membership.entity';
import { GroupBookingLink } from './entities/group-booking-link.entity';
import { GroupBookingLinkParticipant } from './entities/group-booking-link-participant.entity';
import { GroupBookingLinksController } from './group-booking-links.controller';
import { GroupBookingLinksService } from './group-booking-links.service';
import { PublicGroupBookingController } from './public-group-booking.controller';
import { GroupAvailabilityService } from './services/group-availability.service';
import { GroupBookingService } from './services/group-booking.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GroupBookingLink,
      GroupBookingLinkParticipant,
      CalendarForm,
      Calendar,
      CalendarMember,
      Membership,
    ]),
    CalendarAvailabilityModule,
    FormsModule,
    AppointmentsModule,
  ],
  controllers: [GroupBookingLinksController, PublicGroupBookingController],
  providers: [GroupBookingLinksService, GroupAvailabilityService, GroupBookingService],
  exports: [GroupBookingLinksService, GroupAvailabilityService],
})
export class GroupBookingLinksModule {}
