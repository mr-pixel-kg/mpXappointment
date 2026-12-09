import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BookingRegistryModule } from '../booking-registry/booking-registry.module';
import { CalendarsModule } from '../calendars/calendars.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { PluginsModule } from '../plugins/plugins.module';
import { RedirectsModule } from '../redirects/redirects.module';
import { MediaModule } from '../media/media.module';
import { StorageModule } from '../../storage/storage.module';
import { Form } from '../forms/entities/form.entity';
import { Organization } from './entities/organization.entity';
import { OrganizationQuota } from './entities/organization-quota.entity';
import { OrganizationQuotaPlugin } from './entities/organization-quota-plugin.entity';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationQuotaService } from './services/organization-quota.service';
import { StatsService } from './services/stats.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, OrganizationQuota, OrganizationQuotaPlugin, Form]),
    BookingRegistryModule,
    forwardRef(() => MembershipsModule),
    forwardRef(() => CalendarsModule),
    forwardRef(() => PluginsModule),
    MediaModule,
    StorageModule,
    RedirectsModule,
  ],
  controllers: [OrganizationsController],
  providers: [OrganizationsService, OrganizationQuotaService, StatsService],
  exports: [OrganizationsService, OrganizationQuotaService, StatsService, TypeOrmModule],
})
export class OrganizationsModule {}
