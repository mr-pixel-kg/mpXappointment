import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { MailService } from '../../modules/mail/mail.service';

@Injectable()
export class MailHealthIndicator {
  private readonly logger = new Logger(MailHealthIndicator.name);

  constructor(
    private readonly mailService: MailService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      const isConnected = await this.mailService.verifyConnection();

      if (!isConnected) {
        this.logger.warn('Mail health check failed: connection returned false');
        return indicator.down({ message: 'Mail connection returned false' });
      }

      this.logger.debug('Mail health check passed');
      return indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Mail health check failed: ${errorMessage}`);
      return indicator.down({
        message: errorMessage,
      });
    }
  }
}
