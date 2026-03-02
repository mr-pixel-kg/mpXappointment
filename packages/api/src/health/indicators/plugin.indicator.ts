import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { PluginIdEnum } from '../../modules/plugins/constants/plugin.constants';
import { PluginInvokerService } from '../../modules/plugins/infrastructure/services/plugin-invoker.service';

@Injectable()
export class PluginHealthIndicator {
  private readonly logger = new Logger(PluginHealthIndicator.name);

  constructor(
    private readonly pluginInvoker: PluginInvokerService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async checkAll(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    if (!this.pluginInvoker.hasHealthProviders()) {
      this.logger.debug('No plugin health providers registered');
      return indicator.up({ message: 'No plugin health providers registered' });
    }

    try {
      const results = await this.pluginInvoker.checkAllHealth();

      const pluginStatuses: Record<string, unknown> = {};
      let allHealthy = true;

      for (const result of results) {
        pluginStatuses[result.pluginId] = {
          name: result.name,
          healthy: result.status.healthy,
          message: result.status.message,
          details: result.status.details,
        };

        if (!result.status.healthy) {
          allHealthy = false;
          this.logger.warn(
            `Plugin health check failed for ${result.name}: ${result.status.message}`,
          );
        }
      }

      if (!allHealthy) {
        return indicator.down({ plugins: pluginStatuses });
      }

      this.logger.debug('All plugin health checks passed');
      return indicator.up({ plugins: pluginStatuses });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Plugin health check failed: ${errorMessage}`);
      return indicator.down({ message: errorMessage });
    }
  }

  async checkOne(key: string, pluginId: PluginIdEnum): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    const provider = this.pluginInvoker.getHealthProvider(pluginId);

    if (!provider) {
      return indicator.down({
        message: `Plugin '${pluginId}' not found or has no health provider`,
      });
    }

    try {
      const result = await this.pluginInvoker.checkHealthForPlugin(pluginId);

      if (!result || !result.status.healthy) {
        return indicator.down({
          name: result?.name ?? provider.name,
          message: result?.status.message,
          details: result?.status.details,
        });
      }

      return indicator.up({
        name: result.name,
        message: result.status.message,
        details: result.status.details,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return indicator.down({ message: errorMessage });
    }
  }
}
