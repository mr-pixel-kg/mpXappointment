import { Module } from '@nestjs/common';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { UserOrganization } from '@/module/organizations/entities/user-organization.entity';
import { OrganizationsModule } from '@/module/organizations/organizations.module';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Appointment } from '@/module/calendars/entities/appointment.entity';

@Module({
  imports: [
    OrganizationsModule,
    TypeOrmModule.forFeature([
      Organization,
      UserOrganization,
      Calendar,
      Appointment,
    ]),
  ],
  controllers: [CalendarsController],
  providers: [CalendarsService],
})
export class CalendarsModule {}
