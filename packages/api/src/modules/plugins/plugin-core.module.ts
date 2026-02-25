import { forwardRef, Global, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrganizationsModule } from '../organizations/organizations.module';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { CalendarPluginConfig } from './entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from './entities/organization-plugin-config.entity';
import { PluginData } from './entities/plugin-data.entity';
import { PluginQuotaPort } from './infrastructure/interfaces/plugin-quota.port';
import { PluginDiscoveryService } from './infrastructure/services/plugin-discovery.service';
import { PluginRegistryService } from './infrastructure/services/plugin-registry.service';
import { PluginConfigService } from './infrastructure/services/plugin-config.service';
import { PluginI18nService } from './infrastructure/services/plugin-i18n.service';
import { PluginDataService } from './infrastructure/services/plugin-data.service';
import { PluginContextFactory } from './infrastructure/services/plugin-context.factory';
import { PluginLifecycleService } from './infrastructure/services/plugin-lifecycle.service';
import { EventDispatcherService } from './infrastructure/services/event-dispatcher.service';
import { DataProviderRegistryService } from './infrastructure/services/data-provider-registry.service';
import { HealthProviderRegistryService } from './infrastructure/services/health-provider-registry.service';
import { CalendarPluginsService } from './services/calendar-plugins.service';
import { OrganizationPluginsService } from './services/organization-plugins.service';

const SERVICES = [
  PluginDiscoveryService,
  PluginRegistryService,
  PluginConfigService,
  PluginI18nService,
  PluginDataService,
  PluginContextFactory,
  PluginLifecycleService,
  EventDispatcherService,
  DataProviderRegistryService,
  HealthProviderRegistryService,
  CalendarPluginsService,
  OrganizationPluginsService,
];

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarPluginConfig, OrganizationPluginConfig, PluginData]),
    DiscoveryModule,
    forwardRef(() => OrganizationsModule),
  ],
  providers: [
    ...SERVICES,
    {
      provide: PluginQuotaPort,
      useExisting: OrganizationQuotaService,
    },
  ],
  exports: [...SERVICES, PluginQuotaPort],
})
export class PluginCoreModule {}
