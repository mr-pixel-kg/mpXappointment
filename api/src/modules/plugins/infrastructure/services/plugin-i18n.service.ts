import { Injectable } from '@nestjs/common';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { PluginRegistryService } from './plugin-registry.service';

export interface PluginTranslateOptions {
  lang?: string;
  args?: Record<string, unknown>;
}

@Injectable()
export class PluginI18nService {
  private static readonly FALLBACK_LANGUAGE = 'en';

  constructor(private readonly pluginRegistry: PluginRegistryService) {}

  forPlugin(pluginId: string | PluginIdEnum): PluginTranslator {
    const plugin = this.pluginRegistry.getPlugin(pluginId as PluginIdEnum);
    return new PluginTranslator(plugin?.translations ?? {}, PluginI18nService.FALLBACK_LANGUAGE);
  }
}

export class PluginTranslator {
  constructor(
    private readonly translations: Record<string, Record<string, unknown>>,
    private readonly fallbackLang: string,
  ) {}

  t(key: string, options?: PluginTranslateOptions): string {
    const lang = options?.lang || this.fallbackLang;
    const value = this.resolve(lang, key) ?? this.resolve(this.fallbackLang, key) ?? key;
    return options?.args ? this.interpolate(value, options.args) : value;
  }

  private resolve(lang: string, key: string): string | undefined {
    const langData = this.translations[lang];
    if (!langData) return undefined;

    const parts = key.split('.');
    let current: unknown = langData;

    for (const part of parts) {
      if (current == null || typeof current !== 'object') return undefined;
      current = (current as Record<string, unknown>)[part];
    }

    return typeof current === 'string' ? current : undefined;
  }

  private interpolate(value: string, args: Record<string, unknown>): string {
    return value.replace(/\{(\w+)\}/g, (match, k: string) => {
      const v = args[k];
      return v != null ? String(v as string | number | boolean) : match;
    });
  }
}
