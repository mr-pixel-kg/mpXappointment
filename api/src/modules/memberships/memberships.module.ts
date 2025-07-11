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

@Module({
  imports: [
    TypeOrmModule.forFeature([Membership, Organization]),
    UsersModule,
    OrganizationsModule,
    CalendarsModule,
  ],
  providers: [
    MembershipsService,
    { provide: APP_GUARD, useClass: MembershipGuard },
  ],
  controllers: [MembershipsController],
  exports: [MembershipsService],
})
export class MembershipsModule {}
