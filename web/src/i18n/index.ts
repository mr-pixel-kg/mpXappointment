import { createI18n } from 'vue-i18n';
import * as z from 'zod';
import enMessages from './locales/en.json';

const LOCALE_STORAGE_KEY = 'app-locale';

export const SUPPORTED_LOCALES = {
  en: { name: 'English', nativeName: 'English' },
  de: { name: 'German', nativeName: 'Deutsch' },
} as const;

export type SupportedLocale = keyof typeof SUPPORTED_LOCALES;
export type MessageSchema = typeof enMessages;

type TranslateFunction = (key: string, params?: Record<string, unknown>) => string;

function getIssueOrigin(issue: Record<string, unknown>): string {
  return (issue.origin as string) || 'string';
}

function getIssueMinimum(issue: Record<string, unknown>): number {
  const min = issue.minimum;
  return typeof min === 'bigint' ? Number(min) : (min as number) || 0;
}

function getIssueMaximum(issue: Record<string, unknown>): number {
  const max = issue.maximum;
  return typeof max === 'bigint' ? Number(max) : (max as number) || 0;
}

function getIssueExact(issue: Record<string, unknown>): boolean {
  return (issue.exact as boolean) || false;
}

function getIssueFormat(issue: Record<string, unknown>): string {
  return (issue.format as string) || 'regex';
}

function getIssueExpected(issue: Record<string, unknown>): string {
  return (issue.expected as string) || 'unknown';
}

function getIssueReceived(issue: Record<string, unknown>): string {
  return (issue.received as string) || 'unknown';
}

function createZodErrorMap(t: TranslateFunction): z.ZodErrorMap {
  return (issue) => {
    const issueRecord = issue as unknown as Record<string, unknown>;
    switch (issue.code) {
      case 'invalid_type': {
        const received = getIssueReceived(issueRecord);
        if (received === 'undefined' || received === 'null') {
          return { message: t('validation.required') };
        }
        return {
          message: t('validation.invalidType', {
            expected: getIssueExpected(issueRecord),
            received,
          }),
        };
      }

      case 'too_small': {
        const min = getIssueMinimum(issueRecord);
        const origin = getIssueOrigin(issueRecord);

        if (getIssueExact(issueRecord)) {
          return { message: t('validation.exactLength', { length: min }) };
        }

        switch (origin) {
          case 'string':
            return { message: t('validation.minLength', { min }) };
          case 'array':
          case 'set':
          case 'map':
            return { message: t('validation.minItems', { min }) };
          case 'number':
            return { message: t('validation.minValue', { min }) };
          case 'date':
            return { message: t('validation.minDate', { min }) };
          default:
            return { message: t('validation.minLength', { min }) };
        }
      }

      case 'too_big': {
        const max = getIssueMaximum(issueRecord);
        const origin = getIssueOrigin(issueRecord);

        if (getIssueExact(issueRecord)) {
          return { message: t('validation.exactLength', { length: max }) };
        }

        switch (origin) {
          case 'string':
            return { message: t('validation.maxLength', { max }) };
          case 'array':
          case 'set':
          case 'map':
            return { message: t('validation.maxItems', { max }) };
          case 'number':
            return { message: t('validation.maxValue', { max }) };
          case 'date':
            return { message: t('validation.maxDate', { max }) };
          case 'file':
            return { message: t('validation.maxFileSize', { max }) };
          default:
            return { message: t('validation.maxLength', { max }) };
        }
      }

      case 'invalid_format': {
        const format = getIssueFormat(issueRecord);
        const formatKey = `validation.format.${format}`;
        const translated = t(formatKey);
        if (translated === formatKey) {
          return { message: t('validation.invalid') };
        }
        return { message: translated };
      }

      case 'invalid_value':
        return { message: t('validation.invalidValue') };

      case 'not_multiple_of':
        return { message: t('validation.notMultipleOf') };

      case 'unrecognized_keys':
        return { message: t('validation.unrecognizedKeys') };

      case 'invalid_union':
        return { message: t('validation.invalidUnion') };

      case 'invalid_key':
        return { message: t('validation.invalidKey') };

      case 'invalid_element':
        return { message: t('validation.invalidElement') };

      case 'custom':
        return issue.message ? { message: issue.message } : { message: t('validation.invalid') };

      default:
        return { message: t('validation.invalid') };
    }
  };
}

function configureZodErrorMap(): void {
  const t = i18n.global.t as TranslateFunction;
  z.config({ customError: createZodErrorMap(t) });
}

function getInitialLocale(): SupportedLocale {
  const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
  if (saved && saved in SUPPORTED_LOCALES) {
    return saved as SupportedLocale;
  }

  const browserLang = navigator.language?.split('-')[0];
  if (browserLang && browserLang in SUPPORTED_LOCALES) {
    return browserLang as SupportedLocale;
  }

  return 'en';
}

export const i18n = createI18n({
  locale: getInitialLocale(),
  fallbackLocale: 'en',
  messages: { en: enMessages },
});

type LocaleLoader = () => Promise<{ default: MessageSchema }>;

const localeLoaders: Record<SupportedLocale, LocaleLoader> = {
  en: () => Promise.resolve({ default: enMessages }),
  de: () => import('./locales/de.json') as unknown as Promise<{ default: MessageSchema }>,
};

interface I18nGlobal {
  locale: { value: string };
  availableLocales: string[];
  setLocaleMessage(locale: string, messages: MessageSchema): void;
}

export async function setLocale(locale: SupportedLocale): Promise<void> {
  const global = i18n.global as unknown as I18nGlobal;

  if (!global.availableLocales.includes(locale)) {
    const messages = await localeLoaders[locale]();
    global.setLocaleMessage(locale, messages.default);
  }

  global.locale.value = locale;
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  document.documentElement.setAttribute('lang', locale);

  configureZodErrorMap();
}

export async function initializeI18n(): Promise<void> {
  const locale = getInitialLocale();
  document.documentElement.setAttribute('lang', locale);

  if (locale !== 'en') {
    await setLocale(locale);
  } else {
    configureZodErrorMap();
  }
}
