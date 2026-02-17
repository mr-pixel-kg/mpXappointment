import { forwardRef, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrganizationsModule } from '../../../organizations/organizations.module';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';
import { PluginData } from '../../entities/plugin-data.entity';
import { CalendarPluginsService } from '../../services/calendar-plugins.service';
import { PluginConfigService } from '../../infrastructure/services/plugin-config.service';
import { PluginDataService } from '../../infrastructure/services/plugin-data.service';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';
import { PluginRegistryService } from '../../infrastructure/services/plugin-registry.service';
import { MicrosoftOAuthController } from './controllers/microsoft-oauth.controller';
import { MicrosoftAppointmentHandler } from './handlers/microsoft-appointment.handler';
import { MicrosoftCalendarPlugin } from './microsoft-calendar.plugin';
import { MicrosoftCalendarAvailabilityProvider } from './providers/microsoft-availability.provider';
import { MicrosoftCalendarHealthProvider } from './providers/microsoft-calendar-health.provider';
import { MicrosoftGraphService } from './services/microsoft-graph.service';
import { MsalService } from './services/msal.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarPluginConfig, OrganizationPluginConfig, PluginData]),
    DiscoveryModule,
    forwardRef(() => OrganizationsModule),
  ],
  controllers: [MicrosoftOAuthController],
  providers: [
    MsalService,
    MicrosoftGraphService,
    MicrosoftCalendarPlugin,
    MicrosoftAppointmentHandler,
    MicrosoftCalendarAvailabilityProvider,
    MicrosoftCalendarHealthProvider,
    PluginRegistryService,
    PluginI18nService,
    PluginConfigService,
    PluginDataService,
    CalendarPluginsService,
  ],
  exports: [MicrosoftGraphService],
})
export class MicrosoftCalendarPluginModule {}
