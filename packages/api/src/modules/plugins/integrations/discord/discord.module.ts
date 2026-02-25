import { Module } from '@nestjs/common';

import { DiscordAppointmentHandler } from './handlers/discord-appointment.handler';
import { DiscordHealthProvider } from './providers/discord-health.provider';
import { DiscordWebhookService } from './services/discord-webhook.service';
import { DiscordPlugin } from './discord.plugin';

@Module({
  providers: [
    DiscordPlugin,
    DiscordWebhookService,
    DiscordAppointmentHandler,
    DiscordHealthProvider,
  ],
})
export class DiscordPluginModule {}
