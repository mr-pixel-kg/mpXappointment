import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { MailService } from '../../modules/mail/mail.service';

@Injectable()
export class MailHealthIndicator {
  constructor(
    private readonly mailService: MailService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      const isConnected = await this.mailService.verifyConnection();

      if (!isConnected) {
        return indicator.down({ message: 'Mail connection returned false' });
      }

      return indicator.up();
    } catch (error) {
      return indicator.down({
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
