import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PluginStorageEntity } from '../entities/plugin-storage.entity';
import { PluginStorage } from '../interfaces/plugin.interface';

@Injectable()
export class PluginStorageService {
  constructor(
    @InjectPinoLogger(PluginStorageService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(PluginStorageEntity)
    private readonly storageRepository: Repository<PluginStorageEntity>,
  ) {}

  getPluginStorage(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): PluginStorage {
    const scope = this.buildScope(pluginId, organizationId, calendarId);

    return {
      get: <T = any>(key: string) => this.get<T>(scope, key),
      set: <T = any>(key: string, value: T, ttl?: number) =>
        this.set<T>(scope, key, value, ttl),
      delete: (key: string) => this.delete(scope, key),
      clear: () => this.clear(scope),
      keys: (pattern?: string) => this.keys(scope, pattern),
    };
  }

  private async get<T = any>(scope: string, key: string): Promise<T | null> {
    try {
      const entry = await this.storageRepository.findOne({
        where: { scope, key },
      });

      if (!entry) {
        return null;
      }

      if (entry.expiresAt && entry.expiresAt < new Date()) {
        await this.storageRepository.delete({ id: entry.id });
        return null;
      }

      return entry.value as T;
    } catch (error) {
      this.logger.error(
        `Failed to get storage key ${key} for scope ${scope}`,
        error.stack,
      );
      throw error;
    }
  }

  private async set<T = any>(
    scope: string,
    key: string,
    value: T,
    ttl?: number,
  ): Promise<void> {
    try {
      const expiresAt = ttl ? new Date(Date.now() + ttl * 1000) : undefined;

      await this.storageRepository.upsert(
        {
          scope,
          key,
          value: value as any,
          expiresAt,
        },
        ['scope', 'key'],
      );
    } catch (error) {
      this.logger.error(
        `Failed to set storage key ${key} for scope ${scope}`,
        error.stack,
      );
      throw error;
    }
  }

  private async delete(scope: string, key: string): Promise<void> {
    try {
      await this.storageRepository.delete({ scope, key });
    } catch (error) {
      this.logger.error(
        `Failed to delete storage key ${key} for scope ${scope}`,
        error.stack,
      );
      throw error;
    }
  }

  private async clear(scope: string): Promise<void> {
    try {
      await this.storageRepository.delete({ scope });
      this.logger.info(`Cleared all storage for scope ${scope}`);
    } catch (error) {
      this.logger.error(
        `Failed to clear storage for scope ${scope}`,
        error.stack,
      );
      throw error;
    }
  }

  private async keys(scope: string, pattern?: string): Promise<string[]> {
    try {
      const query = this.storageRepository
        .createQueryBuilder('storage')
        .select('storage.key')
        .where('storage.scope = :scope', { scope });

      if (pattern) {
        const likePattern = pattern.replace(/\*/g, '%');
        query.andWhere('storage.key LIKE :pattern', { pattern: likePattern });
      }

      const results = await query.getMany();
      return results.map((r) => r.key);
    } catch (error) {
      this.logger.error(`Failed to get keys for scope ${scope}`, error.stack);
      throw error;
    }
  }

  private buildScope(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): string {
    return calendarId
      ? `${pluginId}:${organizationId}:${calendarId}`
      : `${pluginId}:${organizationId}`;
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredEntries(): Promise<void> {
    try {
      const result = await this.storageRepository.delete({
        expiresAt: LessThan(new Date()),
      });

      if (result.affected && result.affected > 0) {
        this.logger.info(
          `Cleaned up ${result.affected} expired storage entries`,
        );
      }
    } catch (error) {
      this.logger.error(
        'Failed to cleanup expired storage entries',
        error.stack,
      );
    }
  }

  async getStorageStats(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<{ count: number; estimatedSizeMB: number }> {
    const scope = this.buildScope(pluginId, organizationId, calendarId);

    try {
      const entries = await this.storageRepository.find({ where: { scope } });

      const estimatedSizeBytes = entries.reduce(
        (sum, entry) => sum + JSON.stringify(entry.value).length,
        0,
      );

      return {
        count: entries.length,
        estimatedSizeMB: estimatedSizeBytes / (1024 * 1024),
      };
    } catch (error) {
      this.logger.error(
        `Failed to get storage stats for scope ${scope}`,
        error.stack,
      );
      return { count: 0, estimatedSizeMB: 0 };
    }
  }
}
