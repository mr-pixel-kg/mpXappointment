import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { UsersModule } from '@/module/users/users.module';
import { AuthModule } from './module/auth/auth.module';
import { OrganizationsModule } from '@/module/organizations/organizations.module';
import { CalendarsModule } from './module/calendars/calendars.module';
import { TimeSegmentsModule } from './module/time-segments/time-segments.module';
import { MembersModule } from './module/members/members.module';
import { AppointmentsModule } from './module/appointments/appointments.module';
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    OrganizationsModule,
    CalendarsModule,
    TimeSegmentsModule,
    MembersModule,
    AppointmentsModule,
  ],
})
export class AppModule {}
