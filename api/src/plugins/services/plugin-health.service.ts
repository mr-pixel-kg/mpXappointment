import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginConfig } from '../entities/plugin-config.entity';
import { PluginSyncLog } from '../entities/plugin-sync-log.entity';
import { PluginManager } from './plugin-manager.service';
import { PluginConfigService } from './plugin-config.service';
import { PluginMetrics, OperationMetrics } from '../dto/plugin-metrics.dto';

@Injectable()
export class PluginHealthService {
  private readonly logger = new Logger(PluginHealthService.name);
  private readonly metricsCache = new Map<string, PluginMetrics>();
  private readonly cacheRefreshInterval = 5 * 60 * 1000;
  private readonly intervalHandle?: NodeJS.Timeout;

  constructor(
    @InjectRepository(PluginConfig)
    private readonly configRepo: Repository<PluginConfig>,
    @InjectRepository(PluginSyncLog)
    private readonly syncLogRepo: Repository<PluginSyncLog>,
    private readonly pluginManager: PluginManager,
    private readonly configService: PluginConfigService,
  ) {
    this.intervalHandle = setInterval(
      () => void this.refreshCache(),
      this.cacheRefreshInterval,
    );
  }

  onModuleDestroy() {
    // close health checks when application stops
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
    }
  }

  async performHealthChecks(): Promise<void> {
    try {
      const configs = await this.configRepo.find({
        where: { enabled: true },
        select: ['id', 'organizationId', 'pluginName', 'healthStatus'],
      });

      this.logger.debug(
        `Performing health checks for ${configs.length} plugin configurations`,
      );

      for (const config of configs) {
        try {
          await this.checkPluginHealth(config);
        } catch (error) {
          this.logger.error(
            `Health check failed for plugin ${config.pluginName} in org ${config.organizationId}: ${error.message}`,
          );

          await this.configService.updateHealthStatus(config.id, 'unhealthy');
        }
      }
    } catch (error) {
      this.logger.error(`Failed to perform health checks: ${error.message}`);
      throw error;
    }
  }

  private async checkPluginHealth(
    config: Pick<
      PluginConfig,
      'id' | 'organizationId' | 'pluginName' | 'healthStatus'
    >,
  ): Promise<void> {
    try {
      const healthData = await this.pluginManager.getPluginHealth(
        config.organizationId,
      );
      const pluginHealth = healthData.find(
        (h) => h.pluginName === config.pluginName,
      );

      if (pluginHealth) {
        const newStatus = pluginHealth.health.status;

        if (config.healthStatus !== newStatus) {
          await this.configService.updateHealthStatus(config.id, newStatus);

          this.logger.log(
            `Updated health status for plugin ${config.pluginName} in org ${config.organizationId}: ${config.healthStatus} -> ${newStatus}`,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Failed to check health for plugin ${config.pluginName}: ${error.message}`,
      );

      await this.configService.updateHealthStatus(config.id, 'unhealthy');
    }
  }

  async getHealthSummaryForOrganization(organizationId: string): Promise<{
    totalPlugins: number;
    healthyPlugins: number;
    degradedPlugins: number;
    unhealthyPlugins: number;
    unknownPlugins: number;
  }> {
    const configs = await this.configRepo.find({
      where: { organizationId, enabled: true },
      select: ['healthStatus'],
    });

    const summary = {
      totalPlugins: configs.length,
      healthyPlugins: configs.filter((c) => c.healthStatus === 'healthy')
        .length,
      degradedPlugins: configs.filter((c) => c.healthStatus === 'degraded')
        .length,
      unhealthyPlugins: configs.filter((c) => c.healthStatus === 'unhealthy')
        .length,
      unknownPlugins: configs.filter((c) => c.healthStatus === 'unknown')
        .length,
    };

    return summary;
  }

  async getDetailedHealthStatus(organizationId: string): Promise<
    Array<{
      pluginName: string;
      status: string;
      lastError?: string;
      lastErrorAt?: Date;
      retryCount: number;
    }>
  > {
    const configs = await this.configRepo.find({
      where: { organizationId, enabled: true },
      select: [
        'pluginName',
        'healthStatus',
        'lastError',
        'lastErrorAt',
        'retryCount',
      ],
    });

    return configs.map((config) => ({
      pluginName: config.pluginName,
      status: config.healthStatus,
      lastError: config.lastError,
      lastErrorAt: config.lastErrorAt,
      retryCount: config.retryCount,
    }));
  }

  recordOperation(
    organizationId: string,
    pluginName: string,
    operation: string,
    success: boolean,
    responseTime: number,
  ): void {
    const cacheKey = `${organizationId}:${pluginName}`;
    const metrics = this.metricsCache.get(cacheKey);

    if (metrics) {
      metrics.totalSyncs++;
      if (success) {
        metrics.successfulSyncs++;
      } else {
        metrics.failedSyncs++;
      }

      metrics.averageResponseTime =
        (metrics.averageResponseTime * (metrics.totalSyncs - 1) +
          responseTime) /
        metrics.totalSyncs;

      switch (operation) {
        case 'create':
          metrics.operationsCount.create++;
          break;
        case 'update':
          metrics.operationsCount.update++;
          break;
        case 'delete':
          metrics.operationsCount.delete++;
          break;
        case 'fetch':
          metrics.operationsCount.fetch++;
          break;
        case 'availability':
          metrics.operationsCount.availability++;
          break;
      }

      metrics.errorRate = (metrics.failedSyncs / metrics.totalSyncs) * 100;
      metrics.lastSyncAt = new Date();
    }
  }

  async getMetrics(
    organizationId: string,
    pluginName: string,
  ): Promise<PluginMetrics> {
    const cacheKey = `${organizationId}:${pluginName}`;

    if (this.metricsCache.has(cacheKey)) {
      return this.metricsCache.get(cacheKey)!;
    }

    return await this.calculateMetrics(organizationId, pluginName);
  }

  async getAllMetrics(organizationId: string): Promise<PluginMetrics[]> {
    const result = await this.syncLogRepo
      .createQueryBuilder('log')
      .select('DISTINCT log.plugin_config_id', 'plugin_config_id')
      .leftJoin('log.pluginConfig', 'config')
      .leftJoin('log.organization', 'organization')
      .where('organization.id = :organizationId', { organizationId })
      .getRawMany();

    const metrics: PluginMetrics[] = [];

    for (const row of result) {
      const config = await this.syncLogRepo
        .createQueryBuilder('log')
        .leftJoin('log.pluginConfig', 'config')
        .select('config.pluginName')
        .where('log.plugin_config_id = :configId', {
          configId: row.plugin_config_id,
        })
        .getRawOne();

      if (config) {
        const pluginMetrics = await this.getMetrics(
          organizationId,
          config.config_pluginName,
        );
        metrics.push(pluginMetrics);
      }
    }

    return metrics;
  }

  private async calculateMetrics(
    organizationId: string,
    pluginName: string,
  ): Promise<PluginMetrics> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const query = this.syncLogRepo
      .createQueryBuilder('log')
      .leftJoin('log.pluginConfig', 'config')
      .leftJoin('log.organization', 'organization')
      .where('organization.id = :organizationId', { organizationId })
      .andWhere('config.pluginName = :pluginName', { pluginName })
      .andWhere('log.createdAt >= :since', { since: thirtyDaysAgo });

    const logs = await query.getMany();

    const totalSyncs = logs.length;
    const successfulSyncs = logs.filter(
      (log) => log.syncStatus === 'success',
    ).length;
    const failedSyncs = logs.filter(
      (log) => log.syncStatus === 'failure',
    ).length;

    const responseTimes = logs
      .filter((log) => log.responseTimeMs !== null)
      .map((log) => log.responseTimeMs!);

    const averageResponseTime =
      responseTimes.length > 0
        ? responseTimes.reduce((sum, time) => sum + time, 0) /
          responseTimes.length
        : 0;

    const operationsCount: OperationMetrics = {
      create: logs.filter((log) => log.operationType === 'create').length,
      update: logs.filter((log) => log.operationType === 'update').length,
      delete: logs.filter((log) => log.operationType === 'delete').length,
      fetch: logs.filter((log) => log.operationType === 'fetch').length,
      availability: 0,
    };

    const lastSyncLog = logs.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    )[0];

    const metrics: PluginMetrics = {
      pluginName,
      organizationId,
      totalSyncs,
      successfulSyncs,
      failedSyncs,
      averageResponseTime,
      lastSyncAt: lastSyncLog?.createdAt,
      errorRate: totalSyncs > 0 ? (failedSyncs / totalSyncs) * 100 : 0,
      uptime: totalSyncs > 0 ? (successfulSyncs / totalSyncs) * 100 : 0,
      operationsCount,
    };

    const cacheKey = `${organizationId}:${pluginName}`;
    this.metricsCache.set(cacheKey, metrics);

    return metrics;
  }

  private async refreshCache(): Promise<void> {
    try {
      const combinations = await this.syncLogRepo
        .createQueryBuilder('log')
        .leftJoin('log.pluginConfig', 'config')
        .leftJoin('log.organization', 'organization')
        .select(['organization.id', 'config.pluginName'])
        .distinct(true)
        .getRawMany();

      for (const combo of combinations) {
        await this.calculateMetrics(
          combo.organization_id,
          combo.config_pluginName,
        );
      }

      this.logger.debug(
        `Refreshed metrics cache for ${combinations.length} plugin configurations`,
      );
    } catch (error) {
      this.logger.error(`Failed to refresh metrics cache: ${error.message}`);
    }
  }

  async getHealthAndMetricsSummary(organizationId: string): Promise<{
    totalPlugins: number;
    healthyPlugins: number;
    degradedPlugins: number;
    unhealthyPlugins: number;
    unknownPlugins: number;
    totalSyncs: number;
    successRate: number;
    averageResponseTime: number;
  }> {
    const healthSummary =
      await this.getHealthSummaryForOrganization(organizationId);
    const metrics = await this.getAllMetrics(organizationId);

    const totalSyncs = metrics.reduce((sum, m) => sum + m.totalSyncs, 0);
    const totalSuccessful = metrics.reduce(
      (sum, m) => sum + m.successfulSyncs,
      0,
    );
    const successRate =
      totalSyncs > 0 ? (totalSuccessful / totalSyncs) * 100 : 0;
    const averageResponseTime =
      metrics.length > 0
        ? metrics.reduce((sum, m) => sum + m.averageResponseTime, 0) /
          metrics.length
        : 0;

    return {
      ...healthSummary,
      totalSyncs,
      successRate,
      averageResponseTime,
    };
  }
}
