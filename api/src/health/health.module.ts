import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { PluginsModule } from '../modules/plugins/plugins.module';
import { HealthController } from './health.controller';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { PluginHealthIndicator } from './indicators/plugin.indicator';
import { QueueHealthIndicator } from './indicators/queue.indicator';
import { RedisHealthIndicator } from './indicators/redis.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@Module({
  imports: [TerminusModule, PluginsModule],
  controllers: [HealthController],
  providers: [
    StorageHealthIndicator,
    MailHealthIndicator,
    QueueHealthIndicator,
    RedisHealthIndicator,
    PluginHealthIndicator,
  ],
})
export class HealthModule {}
