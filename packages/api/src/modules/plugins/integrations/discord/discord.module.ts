import { forwardRef, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrganizationsModule } from '../../../organizations/organizations.module';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';
import { PluginData } from '../../entities/plugin-data.entity';
import { PluginConfigService } from '../../infrastructure/services/plugin-config.service';
import { PluginDataService } from '../../infrastructure/services/plugin-data.service';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';
import { PluginRegistryService } from '../../infrastructure/services/plugin-registry.service';
import { CalendarPluginsService } from '../../services/calendar-plugins.service';
import { DiscordAppointmentHandler } from './handlers/discord-appointment.handler';
import { DiscordHealthProvider } from './providers/discord-health.provider';
import { DiscordWebhookService } from './services/discord-webhook.service';
import { DiscordPlugin } from './discord.plugin';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarPluginConfig, OrganizationPluginConfig, PluginData]),
    DiscoveryModule,
    forwardRef(() => OrganizationsModule),
  ],
  providers: [
    DiscordPlugin,
    DiscordWebhookService,
    DiscordAppointmentHandler,
    DiscordHealthProvider,
    PluginRegistryService,
    PluginI18nService,
    PluginConfigService,
    PluginDataService,
    CalendarPluginsService,
  ],
})
export class DiscordPluginModule {}
