import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { StorageService } from '../../storage/storage.service';

@Injectable()
export class StorageHealthIndicator {
  private readonly logger = new Logger(StorageHealthIndicator.name);

  constructor(
    private readonly storageService: StorageService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      const isConnected = await this.storageService.verifyConnection();

      if (!isConnected) {
        this.logger.warn('Storage health check failed: connection returned false');
        return indicator.down({ message: 'Storage connection returned false' });
      }

      this.logger.debug('Storage health check passed');
      return indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Storage health check failed: ${errorMessage}`);
      return indicator.down({
        message: errorMessage,
      });
    }
  }
}
