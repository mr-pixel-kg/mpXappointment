import { Module, type OnModuleInit } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { CalendarPluginsController } from './controllers/calendar-plugins.controller';
import { OrganizationPluginsController } from './controllers/organization-plugins.controller';
import { PluginAssetsController } from './controllers/plugin-assets.controller';
import { PluginCoreModule } from './plugin-core.module';
import { PluginContextFactory } from './infrastructure/services/plugin-context.factory';
import { PluginLifecycleService } from './infrastructure/services/plugin-lifecycle.service';
import { PluginRegistryService } from './infrastructure/services/plugin-registry.service';
import { CalendarPluginsService } from './services/calendar-plugins.service';
import { OrganizationPluginsService } from './services/organization-plugins.service';
import { DiscordPluginModule } from './integrations/discord/discord.module';
import { MicrosoftCalendarPluginModule } from './integrations/microsoft-calendar/microsoft-calendar.module';

@Module({
  imports: [
    PluginCoreModule,
    EventEmitterModule.forRoot({
      wildcard: false,
      delimiter: '.',
      newListener: false,
      removeListener: false,
      maxListeners: 10,
      verboseMemoryLeak: true,
      ignoreErrors: false,
    }),
    MicrosoftCalendarPluginModule,
    DiscordPluginModule,
  ],
  controllers: [OrganizationPluginsController, CalendarPluginsController, PluginAssetsController],
})
export class PluginsModule implements OnModuleInit {
  constructor(
    private readonly pluginContextFactory: PluginContextFactory,
    private readonly pluginLifecycleService: PluginLifecycleService,
    private readonly pluginRegistryService: PluginRegistryService,
    private readonly calendarPluginsService: CalendarPluginsService,
    private readonly organizationPluginsService: OrganizationPluginsService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.pluginContextFactory.setCalendarPluginsService(this.calendarPluginsService);
    this.pluginContextFactory.setOrganizationPluginsService(this.organizationPluginsService);
    this.pluginLifecycleService.setDependencies(
      this.pluginRegistryService,
      this.pluginContextFactory,
    );
    await this.pluginLifecycleService.loadAll();
  }
}
