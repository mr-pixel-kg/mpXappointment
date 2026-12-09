import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { MembershipsModule } from '../memberships/memberships.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { RedirectsModule } from '../redirects/redirects.module';
import { TagsModule } from '../tags/tags.module';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';
import { FormSubmission } from './entities/form-submission.entity';
import { FormMembersService } from './form-members.service';
import { FormSubmissionsService } from './form-submissions.service';
import { FormsController } from './forms.controller';
import { FormsService } from './forms.service';
import { SchemaValidationService } from './schema-validation/schema-validation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Form, FormMember, FormSubmission, CalendarForm]),
    forwardRef(() => MembershipsModule),
    forwardRef(() => OrganizationsModule),
    forwardRef(() => TagsModule),
    RedirectsModule,
  ],
  controllers: [FormsController],
  providers: [FormsService, FormMembersService, FormSubmissionsService, SchemaValidationService],
  exports: [
    FormsService,
    FormMembersService,
    FormSubmissionsService,
    SchemaValidationService,
    TypeOrmModule,
  ],
})
export class FormsModule {}
