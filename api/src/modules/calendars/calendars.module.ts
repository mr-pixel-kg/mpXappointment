import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CalendarsController } from './calendars.controller';
import { CalendarsService } from './calendars.service';
import { Calendar } from './entities/calendar.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { TimeSegmentsModule } from '@/modules/time-segments/time-segments.module';
import { CalendarIcon } from '@/modules/calendars/entities/calendar-icon.entity';
import { APP_GUARD } from '@nestjs/core';
import { ContributorAccessGuard } from '@/modules/calendars/guards/contributor-access.guard';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { CalendarGuard } from '@/modules/calendars/guards/calendar.guard';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { FormsModule } from '@/modules/forms/forms.module';
import { InviteToken } from '@/modules/memberships/entities/invite-token.entity';
import { UsersModule } from '@/modules/users/users.module';
import { MailModule } from '@/mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Calendar,
      Contributor,
      Membership,
      CalendarIcon,
      InviteToken,
    ]),
    TimeSegmentsModule,
    NotificationsModule,
    FormsModule,
    UsersModule,
    MailModule,
  ],
  controllers: [CalendarsController],
  providers: [
    CalendarsService,
    MembershipsService,
    { provide: APP_GUARD, useClass: ContributorAccessGuard },
    { provide: APP_GUARD, useClass: CalendarGuard },
  ],
  exports: [CalendarsService],
})
export class CalendarsModule {}
