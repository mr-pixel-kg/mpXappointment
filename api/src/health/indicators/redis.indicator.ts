import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { RedisService } from '../../redis/redis.service';

@Injectable()
export class RedisHealthIndicator {
  private readonly logger = new Logger(RedisHealthIndicator.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      const isConnected = await this.redisService.ping();

      if (!isConnected) {
        this.logger.warn('Redis health check failed: ping returned false');
        return indicator.down({ message: 'Redis ping returned false' });
      }

      this.logger.debug('Redis health check passed');
      return indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Redis health check failed: ${errorMessage}`);
      return indicator.down({
        message: errorMessage,
      });
    }
  }
}
