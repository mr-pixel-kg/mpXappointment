import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarsModule } from '../calendars/calendars.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { MediaModule } from '../media/media.module';
import { StorageModule } from '../../storage/storage.module';
import { Form } from '../forms/entities/form.entity';
import { Organization } from './entities/organization.entity';
import { OrganizationQuota } from './entities/organization-quota.entity';
import { OrganizationQuotaPlugin } from './entities/organization-quota-plugin.entity';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationQuotaService } from './services/organization-quota.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, OrganizationQuota, OrganizationQuotaPlugin, Form]),
    forwardRef(() => MembershipsModule),
    forwardRef(() => CalendarsModule),
    MediaModule,
    StorageModule,
  ],
  controllers: [OrganizationsController],
  providers: [OrganizationsService, OrganizationQuotaService],
  exports: [OrganizationsService, OrganizationQuotaService, TypeOrmModule],
})
export class OrganizationsModule {}
