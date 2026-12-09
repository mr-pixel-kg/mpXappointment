import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StorageModule } from '../../storage/storage.module';
import { AuditModule } from '../audit/audit.module';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { CalendarsModule } from '../calendars/calendars.module';
import { Form } from '../forms/entities/form.entity';
import { FormsModule } from '../forms/forms.module';
import { InvitationsModule } from '../invitations/invitations.module';
import { OrganizationInvitation } from '../invitations/entities/organization-invitation.entity';
import { MembershipsModule } from '../memberships/memberships.module';
import { MediaModule } from '../media/media.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { RedirectsModule } from '../redirects/redirects.module';
import { UsersModule } from '../users/users.module';

import { BulkController } from './bulk.controller';
import { CsvParserService } from './services/csv-parser.service';
import { ZipHandlerService } from './services/zip-handler.service';
import { MemberResolverService } from './services/member-resolver.service';
import { BulkImportService } from './services/bulk-import.service';
import { BulkExportService } from './services/bulk-export.service';
import { InvitationsImportProcessor } from './processors/invitations-import.processor';
import { CalendarsImportProcessor } from './processors/calendars-import.processor';
import { FormsImportProcessor } from './processors/forms-import.processor';
import { CalendarFormsImportProcessor } from './processors/calendar-forms-import.processor';
import { MembersImportProcessor } from './processors/members-import.processor';
import { Membership } from '../memberships/entities/membership.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrganizationInvitation, Calendar, CalendarForm, Form, Membership]),
    forwardRef(() => InvitationsModule),
    forwardRef(() => CalendarsModule),
    forwardRef(() => FormsModule),
    forwardRef(() => OrganizationsModule),
    forwardRef(() => MembershipsModule),
    MediaModule,
    RedirectsModule,
    StorageModule,
    AuditModule,
    UsersModule,
  ],
  controllers: [BulkController],
  providers: [
    CsvParserService,
    ZipHandlerService,
    MemberResolverService,
    BulkImportService,
    BulkExportService,
    InvitationsImportProcessor,
    CalendarsImportProcessor,
    FormsImportProcessor,
    CalendarFormsImportProcessor,
    MembersImportProcessor,
  ],
})
export class BulkModule {}
