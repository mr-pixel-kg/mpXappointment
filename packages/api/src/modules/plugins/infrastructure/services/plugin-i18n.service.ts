import { Injectable } from '@nestjs/common';

import type { PluginIdEnum } from '../../constants/plugin.constants';

export interface PluginTranslateOptions {
  lang?: string;
  args?: Record<string, unknown>;
}

@Injectable()
export class PluginI18nService {
  private static readonly FALLBACK_LANGUAGE = 'en';
  private readonly translationsMap = new Map<string, Record<string, Record<string, unknown>>>();

  registerTranslations(
    pluginId: PluginIdEnum,
    translations: Record<string, Record<string, unknown>>,
  ): void {
    this.translationsMap.set(pluginId, translations);
  }

  forPlugin(pluginId: PluginIdEnum): PluginTranslator {
    const translations = this.translationsMap.get(pluginId) ?? {};
    return new PluginTranslator(translations, PluginI18nService.FALLBACK_LANGUAGE);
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
    return value.replace(/\{(\w+)}/g, (match, k: string) => {
      const v = args[k];
      return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'
        ? String(v)
        : match;
    });
  }
}
