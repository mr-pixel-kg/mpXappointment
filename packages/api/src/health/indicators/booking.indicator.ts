import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { BookingConfig } from '../../config/booking.config';

type BookingProbe = 'liveness' | 'readiness';

const PROBE_TIMEOUT_MS: Record<BookingProbe, number> = {
  liveness: 3000,
  readiness: 8000,
};

@Injectable()
export class BookingHealthIndicator {
  private readonly logger = new Logger(BookingHealthIndicator.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  isAlive(key: string): Promise<HealthIndicatorResult> {
    return this.probe(key, 'liveness');
  }

  isReady(key: string): Promise<HealthIndicatorResult> {
    return this.probe(key, 'readiness');
  }

  private async probe(key: string, probe: BookingProbe): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);
    const config = this.configService.get<BookingConfig>('booking');
    const bookingUrl = config?.API_BOOKING_URL;

    if (!bookingUrl) {
      this.logger.debug('Booking health check skipped: API_BOOKING_URL not configured');
      return indicator.up({ enabled: false });
    }

    try {
      const response = await fetch(`${bookingUrl}/_health/${probe}`, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS[probe]),
      });
      const checks = await this.readChecks(response);

      if (!response.ok) {
        this.logger.warn(`Booking ${probe} check failed: HTTP ${response.status}`);
        return indicator.down({ message: `HTTP ${response.status}`, ...(checks && { checks }) });
      }

      this.logger.debug(`Booking ${probe} check passed`);
      return checks ? indicator.up({ checks }) : indicator.up();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Booking ${probe} check failed: ${errorMessage}`);
      return indicator.down({ message: errorMessage });
    }
  }

  private async readChecks(response: Response): Promise<Record<string, unknown> | null> {
    try {
      const body = (await response.json()) as { checks?: unknown };
      return body.checks && typeof body.checks === 'object'
        ? (body.checks as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
}
