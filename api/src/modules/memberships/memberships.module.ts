import { Module } from '@nestjs/common';
import { MembershipsService } from './memberships.service';
import { MembershipsController } from './memberships.controller';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { UsersModule } from '@/modules/users/users.module';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { APP_GUARD } from '@nestjs/core';
import { MembershipGuard } from '@/modules/memberships/guards/membership.guard';
import { CalendarsModule } from '@/modules/calendars/calendars.module';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { InviteToken } from '@/modules/memberships/entities/invite-token.entity';
import { MailModule } from '@/mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Membership, Organization, InviteToken]),
    UsersModule,
    OrganizationsModule,
    CalendarsModule,
    NotificationsModule,
    MailModule,
  ],
  providers: [
    MembershipsService,
    { provide: APP_GUARD, useClass: MembershipGuard },
  ],
  controllers: [MembershipsController],
  exports: [MembershipsService],
})
export class MembershipsModule {}
