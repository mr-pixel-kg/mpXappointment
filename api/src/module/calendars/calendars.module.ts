import { Module } from '@nestjs/common';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Appointment } from '@/module/appointments/entities/appointment.entity';
import { Membership } from '@/module/members/entities/membership.entity';
import { CalendarPfp } from '@/module/calendars/entities/calendar-pfp.entity';
import { CalendarAccess } from '@/module/calendars/entities/calendar-access.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      Calendar,
      Appointment,
      Membership,
      CalendarPfp,
      CalendarAccess,
    ]),
  ],
  controllers: [CalendarsController],
  providers: [CalendarsService],
  exports: [CalendarsService],
})
export class CalendarsModule {}
