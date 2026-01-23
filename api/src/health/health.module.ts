import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { HealthController } from './health.controller';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { QueueHealthIndicator } from './indicators/queue.indicator';
import { RedisHealthIndicator } from './indicators/redis.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    StorageHealthIndicator,
    MailHealthIndicator,
    QueueHealthIndicator,
    RedisHealthIndicator,
  ],
})
export class HealthModule {}
