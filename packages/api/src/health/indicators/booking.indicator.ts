import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { BookingConfig } from '../../config/booking.config';

@Injectable()
export class BookingHealthIndicator {
  private readonly logger = new Logger(BookingHealthIndicator.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);
    const config = this.configService.get<BookingConfig>('booking');
    const bookingUrl = config?.API_BOOKING_URL;

    if (!bookingUrl) {
      this.logger.debug('Booking health check skipped: API_BOOKING_URL not configured');
      return indicator.up({ enabled: false });
    }

    try {
      const response = await fetch(`${bookingUrl}/_health/liveness`, {
        signal: AbortSignal.timeout(3000),
      });

      if (!response.ok) {
        this.logger.warn(`Booking health check failed: HTTP ${response.status}`);
        return indicator.down({ message: `HTTP ${response.status}` });
      }

      this.logger.debug('Booking health check passed');
      return indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Booking health check failed: ${errorMessage}`);
      return indicator.down({ message: errorMessage });
    }
  }
}
