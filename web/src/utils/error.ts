import { isAxiosError } from 'axios';
import { i18n } from '@/i18n';
import type { ApiError } from '@/types/api.types';

interface I18nGlobal {
  t: (key: string) => string;
}

export function getApiErrorMessage(error: unknown, fallback?: string): string {
  const global = i18n.global as unknown as I18nGlobal;
  const defaultFallback = fallback ?? global.t('errors.generic');
  if (isAxiosError(error) && error.response?.data) {
    const data = error.response.data as ApiError;

    if (Array.isArray(data.message)) {
      return data.message[0] || defaultFallback;
    }

    return data.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return defaultFallback;
}
