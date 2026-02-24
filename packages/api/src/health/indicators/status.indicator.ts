import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { StatusService } from '../../modules/status/status.service';

@Injectable()
export class StatusHealthIndicator {
  private readonly logger = new Logger(StatusHealthIndicator.name);

  constructor(
    private readonly statusService: StatusService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    if (!this.statusService.isEnabled()) {
      this.logger.debug('Status health check skipped: not enabled');
      return indicator.up({ enabled: false });
    }

    try {
      const isConnected = await this.statusService.verifyConnection();

      if (!isConnected) {
        this.logger.warn('Status health check failed: connection returned false');
        return indicator.down({ message: 'Status provider connection returned false' });
      }

      this.logger.debug('Status health check passed');
      return indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Status health check failed: ${errorMessage}`);
      return indicator.down({
        message: errorMessage,
      });
    }
  }
}
