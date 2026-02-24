import { forwardRef, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarMember } from '../calendars/entities/calendar-member.entity';
import { Form } from '../forms/entities/form.entity';
import { FormMember } from '../forms/entities/form-member.entity';
import { Membership } from '../memberships/entities/membership.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { UsersModule } from '../users/users.module';
import { RbacGuard } from './guards/rbac.guard';
import { RbacService } from './rbac.service';

@Global()
@Module({
  imports: [
    forwardRef(() => UsersModule),
    TypeOrmModule.forFeature([
      Organization,
      Membership,
      Calendar,
      CalendarMember,
      Form,
      FormMember,
    ]),
  ],
  providers: [
    RbacService,
    {
      provide: APP_GUARD,
      useClass: RbacGuard,
    },
  ],
  exports: [RbacService],
})
export class RbacModule {}
