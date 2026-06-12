import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { CalendarPluginsController } from './controllers/calendar-plugins.controller';
import { OrganizationPluginsController } from './controllers/organization-plugins.controller';
import { PluginAssetsController } from './controllers/plugin-assets.controller';
import { PluginCoreModule } from './plugin-core.module';
import { DiscordPluginModule } from './integrations/discord/discord.module';
import { GoogleCalendarPluginModule } from './integrations/google-calendar/google-calendar.module';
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
    GoogleCalendarPluginModule,
    DiscordPluginModule,
  ],
  controllers: [OrganizationPluginsController, CalendarPluginsController, PluginAssetsController],
})
export class PluginsModule {}
