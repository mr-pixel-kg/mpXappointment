import type { I18nService } from 'nestjs-i18n';

import * as enMail from '../../i18n/en/mail.json';
import * as deMail from '../../i18n/de/mail.json';

type TranslationRecord = Record<string, unknown>;

const translations: Record<string, TranslationRecord> = {
  en: { mail: enMail },
  de: { mail: deMail },
};

function getNestedValue(obj: TranslationRecord, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as TranslationRecord)[part];
  }

  return typeof current === 'string' || (typeof current === 'object' && current !== null)
    ? current
    : undefined;
}

function valueToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

function interpolate(str: string, args?: Record<string, unknown>): string {
  if (!args) return str;
  return str.replace(/\{(\w+)}/g, (_, key: string) => {
    const value = args[key];
    return value !== undefined ? valueToString(value) : `{${key}}`;
  });
}

function interpolateDeep(value: unknown, args?: Record<string, unknown>): unknown {
  if (typeof value === 'string') return interpolate(value, args);
  if (Array.isArray(value)) return value.map((item) => interpolateDeep(item, args));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as TranslationRecord).map(([key, child]) => [
        key,
        interpolateDeep(child, args),
      ]),
    );
  }
  return value;
}

export function createMockI18nService(defaultLang = 'en'): jest.Mocked<I18nService> {
  return {
    t: jest
      .fn()
      .mockImplementation(
        (key: string, options?: { lang?: string; args?: Record<string, unknown> }) => {
          const lang = options?.lang || defaultLang;
          const langTranslations = translations[lang] || translations.en;
          const value = getNestedValue(langTranslations, key);
          if (value === undefined) return interpolate(key, options?.args);
          return interpolateDeep(value, options?.args);
        },
      ),
  } as unknown as jest.Mocked<I18nService>;
}
