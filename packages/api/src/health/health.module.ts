import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { BookingRegistryModule } from '../modules/booking-registry/booking-registry.module';
import { PluginsModule } from '../modules/plugins/plugins.module';
import { StatusModule } from '../modules/status/status.module';
import { HealthController } from './health.controller';
import { BookingHealthIndicator } from './indicators/booking.indicator';
import { BookingRegistryHealthIndicator } from './indicators/booking-registry.indicator';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { PluginHealthIndicator } from './indicators/plugin.indicator';
import { QueueHealthIndicator } from './indicators/queue.indicator';
import { RedisHealthIndicator } from './indicators/redis.indicator';
import { StatusHealthIndicator } from './indicators/status.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@Module({
  imports: [TerminusModule, PluginsModule, StatusModule, BookingRegistryModule],
  controllers: [HealthController],
  providers: [
    BookingHealthIndicator,
    BookingRegistryHealthIndicator,
    StorageHealthIndicator,
    MailHealthIndicator,
    QueueHealthIndicator,
    RedisHealthIndicator,
    PluginHealthIndicator,
    StatusHealthIndicator,
  ],
})
export class HealthModule {}
