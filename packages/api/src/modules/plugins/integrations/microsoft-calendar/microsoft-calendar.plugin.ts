import { Injectable, Logger } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import { BasePlugin, type TranslateFunction } from '../../infrastructure/base-plugin';
import type {
  ConfigFieldOption,
  IDynamicOptionsProvider,
  IOAuthStatusProvider,
  OAuthFieldStatus,
  PluginManifest,
} from '../../infrastructure/interfaces/plugin.interface';
import type { PluginContext } from '../../infrastructure/interfaces/plugin-context.interface';
import { createMicrosoftCalendarManifest } from './microsoft-calendar.manifest';
import { MicrosoftGraphService } from './services/microsoft-graph.service';
import { DYNAMIC_OPTIONS_CALENDARS } from './types/microsoft-calendar.types';

@Injectable()
@Plugin(PluginIdEnum.MICROSOFT_CALENDAR)
export class MicrosoftCalendarPlugin
  extends BasePlugin
  implements IDynamicOptionsProvider, IOAuthStatusProvider
{
  private readonly logger = new Logger(MicrosoftCalendarPlugin.name);

  constructor(private readonly graphService: MicrosoftGraphService) {
    super();
  }

  protected defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
    return createMicrosoftCalendarManifest(t);
  }

  onLoad(context: PluginContext): void {
    context.logger.log('Microsoft Calendar plugin loaded');
  }

  onUnload(context: PluginContext): void {
    context.logger.log('Microsoft Calendar plugin unloaded');
  }

  getSupportedOptionTypes(): string[] {
    return [DYNAMIC_OPTIONS_CALENDARS];
  }

  async getDynamicOptions(
    optionType: string,
    context: PluginContext,
  ): Promise<ConfigFieldOption[]> {
    if (optionType !== DYNAMIC_OPTIONS_CALENDARS) {
      throw new Error(`Unsupported option type: ${optionType}`);
    }

    const calendarId = context.calendarId;
    if (!calendarId) {
      this.logger.warn('No calendar ID in context for dynamic options');
      return [];
    }

    try {
      const isConnected = await this.graphService.isConnected(calendarId);
      if (!isConnected) {
        this.logger.debug('No Microsoft account connected, returning empty calendar options');
        return [];
      }

      const calendars = await this.graphService.listCalendars(calendarId);

      return calendars.map((cal) => ({
        value: cal.id,
        label: cal.name,
        description: cal.isDefault ? 'Default calendar' : undefined,
      }));
    } catch (error) {
      this.logger.warn('Failed to fetch calendars from Microsoft Graph', error);
      return [];
    }
  }

  async getOAuthStatus(context: PluginContext, provider: string): Promise<OAuthFieldStatus> {
    if (provider !== String(PluginIdEnum.MICROSOFT_CALENDAR)) {
      return { connected: false };
    }

    const calendarId = context.calendarId;
    if (!calendarId) {
      return { connected: false };
    }

    try {
      return await this.graphService.getOAuthStatus(calendarId);
    } catch (error) {
      this.logger.warn(`Failed to get OAuth status for calendar ${calendarId}`, error);
      return { connected: false };
    }
  }
}
