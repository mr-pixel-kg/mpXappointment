export class SyncResult {
  success: boolean;
  externalId?: string;
  message?: string;
  errors?: string[];
  warnings?: string[];
  metadata?: Record<string, any>;
  syncedAt: Date;
  retryAfter?: Date;

  static success(
    externalId?: string,
    message?: string,
    metadata?: Record<string, any>,
  ): SyncResult {
    return {
      success: true,
      externalId,
      message,
      metadata,
      syncedAt: new Date(),
    };
  }

  static failure(
    errors: string[],
    message?: string,
    retryAfter?: Date,
  ): SyncResult {
    return {
      success: false,
      errors,
      message,
      retryAfter,
      syncedAt: new Date(),
    };
  }

  static warning(
    warnings: string[],
    externalId?: string,
    message?: string,
  ): SyncResult {
    return {
      success: true,
      warnings,
      externalId,
      message,
      syncedAt: new Date(),
    };
  }
}
