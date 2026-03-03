export class BookingApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly errorCode?: string,
    public readonly isRetryable: boolean = false,
  ) {
    super(message);
    this.name = 'BookingApiError';
  }

  static fromFetchError(error: unknown): BookingApiError {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      const fetchErr = error as { statusCode: number; data?: { message?: string; code?: string } };
      const isRetryable = fetchErr.statusCode >= 500 || fetchErr.statusCode === 429;
      return new BookingApiError(
        fetchErr.data?.message ?? 'An error occurred',
        fetchErr.statusCode,
        fetchErr.data?.code,
        isRetryable,
      );
    }
    return new BookingApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
    );
  }
}

export function getErrorMessageKey(error: unknown): string {
  if (error instanceof BookingApiError) {
    switch (error.statusCode) {
      case 404:
        return 'publicBooking.errors.notFound';
      case 422:
        return 'publicBooking.errors.validation';
      case 429:
        return 'publicBooking.errors.rateLimited';
      default:
        if (error.statusCode && error.statusCode >= 500) return 'publicBooking.errors.serverError';
        return 'publicBooking.errors.generic';
    }
  }
  return 'publicBooking.errors.networkError';
}

export function isRetryableError(error: unknown): boolean {
  return error instanceof BookingApiError && error.isRetryable;
}
