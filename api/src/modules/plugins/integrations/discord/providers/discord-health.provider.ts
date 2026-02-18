import { Injectable, Logger } from '@nestjs/common';

import { PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginHealthProvider } from '../../../infrastructure/decorators/health-provider.decorator';
import type {
  IPluginHealthProvider,
  PluginHealthStatus,
} from '../../../infrastructure/interfaces/health-provider.interface';

@Injectable()
@PluginHealthProvider({
  pluginId: PluginIdEnum.DISCORD,
  name: 'Discord',
  timeout: 10000,
})
export class DiscordHealthProvider implements IPluginHealthProvider {
  private readonly logger = new Logger(DiscordHealthProvider.name);

  async checkHealth(): Promise<PluginHealthStatus> {
    try {
      const response = await fetch('https://discord.com/api/v10/gateway', {
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return {
          healthy: false,
          message: `Discord API returned ${response.status}`,
          details: { statusCode: response.status },
        };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Discord API unreachable: ${message}`);
      return {
        healthy: false,
        message: 'Cannot reach Discord API',
        details: { error: message },
      };
    }

    return {
      healthy: true,
      message: 'Discord API reachable',
      details: { endpoint: 'https://discord.com/api/v10' },
    };
  }
}
