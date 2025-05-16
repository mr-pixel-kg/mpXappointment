import { Module } from '@nestjs/common';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Appointment } from '@/module/calendars/entities/appointment.entity';
import { MembersModule } from '@/module/members/members.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, Calendar, Appointment]),
    MembersModule,
  ],
  controllers: [CalendarsController],
  providers: [CalendarsService],
})
export class CalendarsModule {}
