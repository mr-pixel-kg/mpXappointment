import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StatusConfig } from '../../config/status.config';
import { RedisService } from '../../redis/redis.service';
import { CACHE_KEYS, STATUS_PROVIDER_TOKEN } from './constants/status.constants';
import type {
  Heartbeat,
  Incident,
  Maintenance,
  Monitor,
  StatusOverview,
  StatusSummary,
} from './interfaces/status.interface';
import type { StatusProvider } from './providers/status-provider.interface';

@Injectable()
export class StatusService {
  private readonly logger = new Logger(StatusService.name);
  private readonly config: StatusConfig;
  private readonly cacheEnabled: boolean;
  private readonly cacheTtl: number;

  constructor(
    @Optional()
    @Inject(STATUS_PROVIDER_TOKEN)
    private readonly provider: StatusProvider | null,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {
    this.config = this.configService.getOrThrow<StatusConfig>('status');
    this.cacheEnabled = this.config.API_STATUS_CACHE_ENABLED;
    this.cacheTtl = this.config.API_STATUS_CACHE_TTL_SECONDS;
  }

  isEnabled(): boolean {
    return this.provider !== null;
  }

  async verifyConnection(): Promise<boolean> {
    if (!this.provider) {
      return false;
    }
    try {
      return await this.provider.verify();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Status provider verification failed: ${errorMessage}`);
      return false;
    }
  }

  async getStatusSummary(): Promise<StatusSummary | null> {
    if (!this.provider) return null;

    return this.withCache(CACHE_KEYS.STATUS_SUMMARY, () => this.provider!.getStatusSummary());
  }

  async getStatusOverview(): Promise<StatusOverview | null> {
    if (!this.provider) return null;

    return this.withCache(CACHE_KEYS.STATUS_OVERVIEW, async () => {
      const [summary, monitorsList, incidents, maintenances] = await Promise.all([
        this.provider!.getStatusSummary(),
        this.provider!.getMonitors(),
        this.provider!.getIncidents(),
        this.provider!.getMaintenances(),
      ]);

      return {
        ...summary,
        monitorsList,
        incidents,
        maintenances,
      };
    });
  }

  async getMonitors(): Promise<Monitor[]> {
    if (!this.provider) return [];

    return this.withCache(CACHE_KEYS.MONITORS, () => this.provider!.getMonitors());
  }

  async getMonitor(id: string): Promise<Monitor | null> {
    if (!this.provider) return null;

    return this.withCache(`${CACHE_KEYS.MONITOR}${id}`, () => this.provider!.getMonitor(id));
  }

  async getIncidents(): Promise<Incident[]> {
    if (!this.provider) return [];

    return this.withCache(CACHE_KEYS.INCIDENTS, () => this.provider!.getIncidents());
  }

  async getMaintenances(): Promise<Maintenance[]> {
    if (!this.provider) return [];

    return this.withCache(CACHE_KEYS.MAINTENANCES, () => this.provider!.getMaintenances());
  }

  async getHeartbeats(monitorId?: string): Promise<Heartbeat[]> {
    if (!this.provider) return [];

    const cacheKey = monitorId
      ? `${CACHE_KEYS.HEARTBEATS_BY_MONITOR}${monitorId}`
      : CACHE_KEYS.HEARTBEATS;

    return this.withCache(cacheKey, () => this.provider!.getHeartbeats(monitorId));
  }

  private async withCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (!this.cacheEnabled) {
      return fetcher();
    }

    try {
      const cached = await this.redisService.getJSON<T>(key);
      if (cached !== null) {
        this.logger.debug(`Cache hit: ${key}`);
        return cached;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Cache read failed for ${key}: ${errorMessage}`);
    }

    const data = await fetcher();

    try {
      await this.redisService.setJSON(key, data, this.cacheTtl);
      this.logger.debug(`Cache set: ${key} (TTL: ${this.cacheTtl}s)`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Cache write failed for ${key}: ${errorMessage}`);
    }

    return data;
  }
}
