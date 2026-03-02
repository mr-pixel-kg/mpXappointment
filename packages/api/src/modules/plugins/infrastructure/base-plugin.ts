import { Inject } from '@nestjs/common';

import { PluginIdEnum } from '../constants/plugin.constants';
import { PLUGIN_METADATA_KEY } from './decorators/plugin.decorator';
import { PluginI18nService } from './services/plugin-i18n.service';
import type { IPlugin, PluginManifest } from './interfaces/plugin.interface';
import type { PluginContext } from './interfaces/plugin-context.interface';

export type TranslateFunction = (key: string) => string;

export abstract class BasePlugin implements IPlugin {
  @Inject(PluginI18nService)
  private readonly __pluginI18nService!: PluginI18nService;

  protected abstract defineManifest(t: TranslateFunction): Omit<PluginManifest, 'id'>;

  createManifest(lang?: string): PluginManifest {
    const pluginId = Reflect.getMetadata(PLUGIN_METADATA_KEY, this.constructor) as PluginIdEnum;
    const translator = this.__pluginI18nService.forPlugin(pluginId);
    const t: TranslateFunction = (key: string) => translator.t(key, { lang });
    return { id: pluginId, ...this.defineManifest(t) } as PluginManifest;
  }

  onLoad?(context: PluginContext): void | Promise<void>;
  onUnload?(context: PluginContext): void | Promise<void>;
}
