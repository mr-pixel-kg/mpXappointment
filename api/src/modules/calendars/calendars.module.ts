import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { Calendar } from './entities/calendar.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import {TimeSegmentsModule} from "@/modules/time-segments/time-segments.module";

@Module({
  imports: [TypeOrmModule.forFeature([Calendar, Contributor, Membership]), TimeSegmentsModule],
  controllers: [CalendarsController],
  providers: [CalendarsService],
  exports: [CalendarsService],
})
export class CalendarsModule {}
