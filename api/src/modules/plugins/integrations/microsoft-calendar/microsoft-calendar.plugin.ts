import { Injectable, Logger } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import type {
  ConfigFieldOption,
  IDynamicOptionsProvider,
  IOAuthStatusProvider,
  IPlugin,
  OAuthFieldStatus,
  PluginManifest,
} from '../../infrastructure/interfaces/plugin.interface';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';
import {
  createMicrosoftCalendarManifest,
  MICROSOFT_CALENDAR_MANIFEST,
} from './microsoft-calendar.manifest';
import { MicrosoftGraphService } from './services/microsoft-graph.service';
import { DYNAMIC_OPTIONS_CALENDARS } from './types/microsoft-calendar.types';

@Injectable()
@Plugin(MICROSOFT_CALENDAR_MANIFEST)
export class MicrosoftCalendarPlugin
  implements IPlugin, IDynamicOptionsProvider, IOAuthStatusProvider
{
  private readonly logger = new Logger(MicrosoftCalendarPlugin.name);

  constructor(
    private readonly graphService: MicrosoftGraphService,
    private readonly pluginI18n: PluginI18nService,
  ) {}

  createManifest(lang?: string): PluginManifest {
    return createMicrosoftCalendarManifest(this.pluginI18n, lang);
  }

  onLoad(): void {
    this.logger.log('Microsoft Calendar plugin loaded');
  }

  onUnload(): void {
    this.logger.log('Microsoft Calendar plugin unloaded');
  }

  getSupportedOptionTypes(): string[] {
    return [DYNAMIC_OPTIONS_CALENDARS];
  }

  async getDynamicOptions(
    optionType: string,
    config: Record<string, unknown>,
  ): Promise<ConfigFieldOption[]> {
    if (optionType !== DYNAMIC_OPTIONS_CALENDARS) {
      throw new Error(`Unsupported option type: ${optionType}`);
    }

    const calendarId = config.__calendarId as string | undefined;
    if (!calendarId) {
      this.logger.warn('No calendar ID in config for dynamic options');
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

  async getOAuthStatus(calendarId: string, provider: PluginIdEnum): Promise<OAuthFieldStatus> {
    if (provider !== PluginIdEnum.MICROSOFT_CALENDAR) {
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
