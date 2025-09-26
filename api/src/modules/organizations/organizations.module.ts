import { Module } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { OrganizationsController } from './organizations.controller';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Membership } from '@/modules/memberships/entities/membership.entity';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { APP_GUARD } from '@nestjs/core';
import { OrganizationGuard } from '@/modules/organizations/guards/organization.guard';
import { OrganizationProfilePicture } from '@/modules/organizations/entities/organization-pfp.entity';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { InviteToken } from "@/modules/memberships/entities/invite-token.entity";
import { MailModule } from "@/mail/mail.module";
import { UsersModule } from '@/modules/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      InviteToken,
      Membership,
      OrganizationProfilePicture,
    ]),
    NotificationsModule,
    MailModule,
    UsersModule,
  ],
  providers: [
    MembershipsService,
    OrganizationsService,
    { provide: APP_GUARD, useClass: OrganizationGuard },
  ],
  controllers: [OrganizationsController],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
