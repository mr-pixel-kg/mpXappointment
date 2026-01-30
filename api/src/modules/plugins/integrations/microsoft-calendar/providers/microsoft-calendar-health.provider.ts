import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfidentialClientApplication } from '@azure/msal-node';

import type { PluginsConfig } from '../../../../../config/plugins.config';
import { PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginHealthProvider } from '../../../infrastructure/decorators/health-provider.decorator';
import type {
  IPluginHealthProvider,
  PluginHealthStatus,
} from '../../../infrastructure/interfaces/health-provider.interface';

@Injectable()
@PluginHealthProvider({
  pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
  name: 'Microsoft Calendar',
  timeout: 15000,
})
export class MicrosoftCalendarHealthProvider implements IPluginHealthProvider {
  private readonly logger = new Logger(MicrosoftCalendarHealthProvider.name);
  private readonly pluginsConfig: PluginsConfig;

  constructor(private readonly configService: ConfigService) {
    this.pluginsConfig = this.configService.get<PluginsConfig>('plugins') || {};
  }

  async checkHealth(): Promise<PluginHealthStatus> {
    if (!this.pluginsConfig.API_MICROSOFT_CLIENT_ID) {
      return { healthy: false, message: 'Client ID not configured' };
    }
    if (!this.pluginsConfig.API_MICROSOFT_CLIENT_SECRET) {
      return { healthy: false, message: 'Client secret not configured' };
    }
    if (!this.pluginsConfig.API_MICROSOFT_REDIRECT_URI) {
      return { healthy: false, message: 'Redirect URI not configured' };
    }

    try {
      const app = new ConfidentialClientApplication({
        auth: {
          clientId: this.pluginsConfig.API_MICROSOFT_CLIENT_ID,
          clientSecret: this.pluginsConfig.API_MICROSOFT_CLIENT_SECRET,
          authority: 'https://login.microsoftonline.com/common',
        },
      });

      await app.getAuthCodeUrl({
        scopes: ['Calendars.ReadWrite', 'User.Read', 'offline_access'],
        redirectUri: this.pluginsConfig.API_MICROSOFT_REDIRECT_URI,
        state: 'health-check',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`MSAL configuration error: ${message}`);
      return { healthy: false, message: 'Invalid OAuth configuration' };
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/$metadata', {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return { healthy: false, message: 'Graph API unavailable' };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Graph API error: ${message}`);
      return { healthy: false, message: 'Cannot reach Graph API' };
    }

    return { healthy: true, message: 'Configured and operational' };
  }
}
