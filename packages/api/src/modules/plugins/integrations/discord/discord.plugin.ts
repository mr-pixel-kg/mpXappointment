import { Injectable } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { Plugin } from '../../infrastructure/decorators/plugin.decorator';
import { BasePlugin, type TranslateFunction } from '../../infrastructure/base-plugin';
import type { PluginManifest } from '../../infrastructure/interfaces/plugin.interface';
import type { PluginContext } from '../../infrastructure/interfaces/plugin-context.interface';
import { createDiscordManifest } from './discord.manifest';

@Injectable()
@Plugin(PluginIdEnum.DISCORD)
export class DiscordPlugin extends BasePlugin {
  protected defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'> {
    return createDiscordManifest(t);
  }

  onLoad(context: PluginContext): void {
    context.logger.log('Discord plugin loaded');
  }

  onUnload(context: PluginContext): void {
    context.logger.log('Discord plugin unloaded');
  }
}
