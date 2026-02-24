import { Injectable, Logger } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import type { IPlugin, PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import { PluginI18nService } from '../../infrastructure/services/plugin-i18n.service';
import { createDiscordManifest } from './discord.manifest';

@Injectable()
@Plugin(PluginIdEnum.DISCORD)
export class DiscordPlugin implements IPlugin {
  private readonly logger = new Logger(DiscordPlugin.name);

  constructor(private readonly pluginI18n: PluginI18nService) {}

  createManifest(lang?: string): PluginManifest {
    return createDiscordManifest(this.pluginI18n, lang);
  }

  onLoad(): void {
    this.logger.log('Discord plugin loaded');
  }

  onUnload(): void {
    this.logger.log('Discord plugin unloaded');
  }
}
