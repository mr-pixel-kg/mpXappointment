import { forwardRef, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarsModule } from '../calendars/calendars.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { CalendarPluginsController } from './controllers/calendar-plugins.controller';
import { OrganizationPluginsController } from './controllers/organization-plugins.controller';
import { PluginAssetsController } from './controllers/plugin-assets.controller';
import { CalendarPluginConfig } from './entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from './entities/organization-plugin-config.entity';
import { PluginData } from './entities/plugin-data.entity';
import { DataProviderRegistryService } from './infrastructure/services/data-provider-registry.service';
import { EventDispatcherService } from './infrastructure/services/event-dispatcher.service';
import { PluginDataService } from './infrastructure/services/plugin-data.service';
import { HealthProviderRegistryService } from './infrastructure/services/health-provider-registry.service';
import { PluginConfigService } from './infrastructure/services/plugin-config.service';
import { PluginI18nService } from './infrastructure/services/plugin-i18n.service';
import { PluginRegistryService } from './infrastructure/services/plugin-registry.service';
import { DiscordPluginModule } from './integrations/discord/discord.module';
import { MicrosoftCalendarPluginModule } from './integrations/microsoft-calendar/microsoft-calendar.module';
import { CalendarPluginsService } from './services/calendar-plugins.service';
import { OrganizationPluginsService } from './services/organization-plugins.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarPluginConfig, OrganizationPluginConfig, PluginData]),
    EventEmitterModule.forRoot({
      wildcard: false,
      delimiter: '.',
      newListener: false,
      removeListener: false,
      maxListeners: 10,
      verboseMemoryLeak: true,
      ignoreErrors: false,
    }),
    DiscoveryModule,
    forwardRef(() => CalendarsModule),
    forwardRef(() => OrganizationsModule),

    MicrosoftCalendarPluginModule,
    DiscordPluginModule,
  ],
  controllers: [OrganizationPluginsController, CalendarPluginsController, PluginAssetsController],
  providers: [
    PluginRegistryService,
    PluginConfigService,
    PluginI18nService,
    EventDispatcherService,
    PluginDataService,
    DataProviderRegistryService,
    HealthProviderRegistryService,

    OrganizationPluginsService,
    CalendarPluginsService,
  ],
  exports: [
    EventDispatcherService,
    PluginDataService,
    DataProviderRegistryService,
    HealthProviderRegistryService,
    PluginRegistryService,
    PluginConfigService,
    PluginI18nService,
    CalendarPluginsService,
    OrganizationPluginsService,
  ],
})
export class PluginsModule {}
