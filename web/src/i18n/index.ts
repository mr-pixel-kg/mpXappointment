import { createI18n } from 'vue-i18n';
import { config as zodConfig } from 'zod';

import enMessages from './locales/en.json';
import deMessages from './locales/de.json';

export type MessageSchema = typeof enMessages;
export type SupportedLocale = keyof typeof SUPPORTED_LOCALES;

const LOCALE_STORAGE_KEY = 'app-locale';
const DEFAULT_LOCALE: SupportedLocale = 'en';

export const SUPPORTED_LOCALES = {
  en: { name: 'English', nativeName: 'English' },
  de: { name: 'German', nativeName: 'Deutsch' },
} as const;

function getStoredLocale(): SupportedLocale | null {
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored && stored in SUPPORTED_LOCALES ? (stored as SupportedLocale) : null;
}

function getBrowserLocale(): SupportedLocale | null {
  const browserLang = navigator.language?.split('-')[0];
  return browserLang && browserLang in SUPPORTED_LOCALES ? (browserLang as SupportedLocale) : null;
}

function getInitialLocale(): SupportedLocale {
  return getStoredLocale() ?? getBrowserLocale() ?? DEFAULT_LOCALE;
}

export const i18n = createI18n<[MessageSchema], SupportedLocale, false>({
  legacy: false,
  locale: getInitialLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    en: enMessages,
    de: deMessages as MessageSchema,
  },
});

export function setLocale(locale: SupportedLocale): void {
  i18n.global.locale.value = locale;
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  document.documentElement.setAttribute('lang', locale);
  configureZodErrorMap();
}

export function initializeI18n(): void {
  const locale = getInitialLocale();
  i18n.global.locale.value = locale;
  document.documentElement.setAttribute('lang', locale);
  configureZodErrorMap();
}

type TranslateFn = (key: string, params?: Record<string, unknown>) => string;

interface ZodIssueContext {
  code: string;
  input: unknown;
  origin?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
  exact?: boolean;
  format?: string;
  expected?: string;
  received?: string;
  message?: string;
}

function toNumber(value: number | bigint | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  return typeof value === 'bigint' ? Number(value) : value;
}

function configureZodErrorMap(): void {
  const t: TranslateFn = i18n.global.t;

  zodConfig({
    customError: (issue: ZodIssueContext) => {
      switch (issue.code) {
        case 'invalid_type': {
          if (issue.received === 'undefined' || issue.received === 'null') {
            return t('validation.required');
          }
          return t('validation.invalidType', {
            expected: issue.expected ?? 'unknown',
            received: issue.received ?? 'unknown',
          });
        }

        case 'too_small': {
          const min = toNumber(issue.minimum, 0);
          if (issue.exact) {
            return t('validation.exactLength', { length: min });
          }
          return getTooSmallMessage(t, issue.origin, min);
        }

        case 'too_big': {
          const max = toNumber(issue.maximum, 0);
          if (issue.exact) {
            return t('validation.exactLength', { length: max });
          }
          return getTooBigMessage(t, issue.origin, max);
        }

        case 'invalid_format': {
          const formatKey = `validation.format.${issue.format ?? 'regex'}`;
          const translated = t(formatKey);
          return translated !== formatKey ? translated : t('validation.invalid');
        }

        case 'invalid_value':
          return t('validation.invalidValue');

        case 'not_multiple_of':
          return t('validation.notMultipleOf');

        case 'unrecognized_keys':
          return t('validation.unrecognizedKeys');

        case 'invalid_union':
          return t('validation.invalidUnion');

        case 'invalid_key':
          return t('validation.invalidKey');

        case 'invalid_element':
          return t('validation.invalidElement');

        case 'custom':
          return issue.message ?? t('validation.invalid');

        default:
          return t('validation.invalid');
      }
    },
  });
}

function getTooSmallMessage(t: TranslateFn, origin: string | undefined, min: number): string {
  switch (origin) {
    case 'array':
    case 'set':
    case 'map':
      return t('validation.minItems', { min });
    case 'number':
      return t('validation.minValue', { min });
    case 'date':
      return t('validation.minDate', { min });
    case 'string':
    default:
      return t('validation.minLength', { min });
  }
}

function getTooBigMessage(t: TranslateFn, origin: string | undefined, max: number): string {
  switch (origin) {
    case 'array':
    case 'set':
    case 'map':
      return t('validation.maxItems', { max });
    case 'number':
      return t('validation.maxValue', { max });
    case 'date':
      return t('validation.maxDate', { max });
    case 'file':
      return t('validation.maxFileSize', { max });
    case 'string':
    default:
      return t('validation.maxLength', { max });
  }
}
