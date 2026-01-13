import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MembershipsModule } from '../memberships/memberships.module';
import { Calendar } from './entities/calendar.entity';
import { CalendarMember } from './entities/calendar-member.entity';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { CalendarMembersService } from './calendar-members.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Calendar, CalendarMember]),
    forwardRef(() => MembershipsModule),
  ],
  controllers: [CalendarsController],
  providers: [CalendarsService, CalendarMembersService],
  exports: [CalendarsService, CalendarMembersService, TypeOrmModule],
})
export class CalendarsModule {}
