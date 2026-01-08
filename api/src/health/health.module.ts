import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { HealthController } from './health.controller';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [StorageHealthIndicator, MailHealthIndicator],
})
export class HealthModule {}
