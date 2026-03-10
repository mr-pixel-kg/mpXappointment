import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { BookingRegistryConfig } from '../../config/booking-registry.config';
import { BookingRegistryService } from '../../modules/booking-registry/booking-registry.service';

@Injectable()
export class BookingRegistryHealthIndicator {
  private readonly logger = new Logger(BookingRegistryHealthIndicator.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly bookingRegistryService: BookingRegistryService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);
    const config = this.configService.get<BookingRegistryConfig>('bookingRegistry');

    if (!config?.API_BOOKING_REGISTRY_ENABLED) {
      this.logger.debug('Booking registry health check skipped: not enabled');
      return indicator.up({ enabled: false });
    }

    try {
      const stats = await this.bookingRegistryService.getStats();

      if (stats.dead > 0) {
        return indicator.down({
          healthy: stats.healthy,
          unhealthy: stats.unhealthy,
          dead: stats.dead,
          total: stats.total,
        });
      }

      return indicator.up({
        healthy: stats.healthy,
        unhealthy: stats.unhealthy,
        total: stats.total,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Booking registry health check failed: ${errorMessage}`);
      return indicator.down({ message: errorMessage });
    }
  }
}
