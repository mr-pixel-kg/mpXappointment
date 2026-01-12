import { isAxiosError } from 'axios';

import type { ApiError } from '@/types/api.types';

export function getApiErrorMessage(error: unknown, fallback = 'An error occurred'): string {
  if (isAxiosError(error) && error.response?.data) {
    const data = error.response.data as ApiError;

    if (Array.isArray(data.message)) {
      return data.message[0] || fallback;
    }

    return data.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}
