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
