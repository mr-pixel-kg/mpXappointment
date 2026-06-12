import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

import type { PluginsConfig } from '../../../../../config/plugins.config';
import { PluginIdEnum } from '../../../constants/plugin.constants';
import { PluginHealthProvider } from '../../../infrastructure/decorators/health-provider.decorator';
import type {
  IPluginHealthProvider,
  PluginHealthStatus,
} from '../../../infrastructure/interfaces/health-provider.interface';

@Injectable()
@PluginHealthProvider({
  pluginId: PluginIdEnum.GOOGLE_CALENDAR,
  name: 'Google Calendar',
  timeout: 15000,
})
export class GoogleCalendarHealthProvider implements IPluginHealthProvider {
  private readonly logger = new Logger(GoogleCalendarHealthProvider.name);
  private readonly pluginsConfig: PluginsConfig;

  constructor(private readonly configService: ConfigService) {
    this.pluginsConfig = this.configService.get<PluginsConfig>('plugins') || {};
  }

  async checkHealth(): Promise<PluginHealthStatus> {
    if (!this.pluginsConfig.API_GOOGLE_CLIENT_ID) {
      return { healthy: false, message: 'Client ID not configured' };
    }
    if (!this.pluginsConfig.API_GOOGLE_CLIENT_SECRET) {
      return { healthy: false, message: 'Client secret not configured' };
    }
    if (!this.pluginsConfig.API_GOOGLE_REDIRECT_URI) {
      return { healthy: false, message: 'Redirect URI not configured' };
    }

    try {
      const client = new OAuth2Client({
        clientId: this.pluginsConfig.API_GOOGLE_CLIENT_ID,
        clientSecret: this.pluginsConfig.API_GOOGLE_CLIENT_SECRET,
        redirectUri: this.pluginsConfig.API_GOOGLE_REDIRECT_URI,
      });

      client.generateAuthUrl({
        access_type: 'offline',
        scope: ['https://www.googleapis.com/auth/calendar.events'],
        state: 'health-check',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Google OAuth configuration error: ${message}`);
      return { healthy: false, message: 'Invalid OAuth configuration' };
    }

    try {
      const response = await fetch(
        'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
        {
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!response.ok) {
        return { healthy: false, message: 'Calendar API unavailable' };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Google Calendar API error: ${message}`);
      return { healthy: false, message: 'Cannot reach Google Calendar API' };
    }

    return { healthy: true, message: 'Configured and operational' };
  }
}
