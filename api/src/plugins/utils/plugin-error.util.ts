import { Logger } from '@nestjs/common';

export enum PluginErrorType {
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SYNC_ERROR = 'SYNC_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  PERMISSION_ERROR = 'PERMISSION_ERROR',
  NOT_FOUND_ERROR = 'NOT_FOUND_ERROR',
  CONFLICT_ERROR = 'CONFLICT_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface PluginError {
  type: PluginErrorType;
  message: string;
  originalError?: Error;
  context?: Record<string, any>;
  retryable: boolean;
  pluginName?: string;
  organizationId?: string;
}

export class PluginErrorUtil {
  private static readonly logger = new Logger(PluginErrorUtil.name);

  static createPluginError(
    error: Error | string,
    type?: PluginErrorType,
    context?: Record<string, any>,
    pluginName?: string,
    organizationId?: string,
  ): PluginError {
    const message = typeof error === 'string' ? error : error.message;
    const originalError = typeof error === 'string' ? undefined : error;

    const detectedType = type || this.detectErrorType(message);

    return {
      type: detectedType,
      message: this.sanitizeErrorMessage(message),
      originalError,
      context: context || {},
      retryable: this.isRetryableError(detectedType),
      pluginName,
      organizationId,
    };
  }

  static isRetryableError(errorType: PluginErrorType): boolean {
    const retryableTypes = [
      PluginErrorType.CONNECTION_ERROR,
      PluginErrorType.TIMEOUT_ERROR,
      PluginErrorType.RATE_LIMIT_ERROR,
      PluginErrorType.UNKNOWN_ERROR,
    ];

    return retryableTypes.includes(errorType);
  }

  static toUserFriendlyMessage(error: PluginError): string {
    switch (error.type) {
      case PluginErrorType.CONFIGURATION_ERROR:
        return 'Plugin configuration is invalid. Please check your settings.';

      case PluginErrorType.CONNECTION_ERROR:
        return 'Unable to connect to external service. Please check your network connection and try again.';

      case PluginErrorType.AUTHENTICATION_ERROR:
        return 'Authentication failed. Please verify your credentials.';

      case PluginErrorType.PERMISSION_ERROR:
        return 'Access denied. Please check your permissions.';

      case PluginErrorType.NOT_FOUND_ERROR:
        return 'The requested resource was not found.';

      case PluginErrorType.CONFLICT_ERROR:
        return 'A conflict occurred. The operation could not be completed.';

      case PluginErrorType.RATE_LIMIT_ERROR:
        return 'Rate limit exceeded. Please try again later.';

      case PluginErrorType.TIMEOUT_ERROR:
        return 'The operation timed out. Please try again.';

      case PluginErrorType.VALIDATION_ERROR:
        return 'Invalid data provided. Please check your input.';

      case PluginErrorType.SYNC_ERROR:
        return 'Synchronization failed. Please try again later.';

      default:
        return 'An unexpected error occurred. Please try again or contact support.';
    }
  }

  static logError(error: PluginError, operation?: string): void {
    const logContext = {
      type: error.type,
      pluginName: error.pluginName,
      organizationId: error.organizationId,
      operation,
      retryable: error.retryable,
      ...error.context,
    };

    if (error.type === PluginErrorType.UNKNOWN_ERROR || error.originalError) {
      this.logger.error(
        `Plugin error: ${error.message}`,
        error.originalError?.stack,
        logContext,
      );
    } else {
      this.logger.warn(`Plugin error: ${error.message}`, logContext);
    }
  }

  static getRetryStrategy(error: PluginError): {
    shouldRetry: boolean;
    delayMs: number;
    maxRetries: number;
  } {
    if (!error.retryable) {
      return { shouldRetry: false, delayMs: 0, maxRetries: 0 };
    }

    switch (error.type) {
      case PluginErrorType.RATE_LIMIT_ERROR:
        return { shouldRetry: true, delayMs: 60000, maxRetries: 3 };

      case PluginErrorType.CONNECTION_ERROR:
        return { shouldRetry: true, delayMs: 5000, maxRetries: 5 };

      case PluginErrorType.TIMEOUT_ERROR:
        return { shouldRetry: true, delayMs: 10000, maxRetries: 3 };

      default:
        return { shouldRetry: true, delayMs: 2000, maxRetries: 3 };
    }
  }

  static aggregateErrors(errors: PluginError[]): {
    totalErrors: number;
    retryableErrors: number;
    errorsByType: Record<PluginErrorType, number>;
    uniqueMessages: string[];
  } {
    const errorsByType: Record<PluginErrorType, number> = {} as any;
    const uniqueMessages = new Set<string>();
    let retryableErrors = 0;

    for (const error of errors) {
      errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
      uniqueMessages.add(error.message);

      if (error.retryable) {
        retryableErrors++;
      }
    }

    return {
      totalErrors: errors.length,
      retryableErrors,
      errorsByType,
      uniqueMessages: Array.from(uniqueMessages),
    };
  }

  private static detectErrorType(message: string): PluginErrorType {
    const lowerMessage = message.toLowerCase();

    if (
      lowerMessage.includes('connection') ||
      lowerMessage.includes('network') ||
      lowerMessage.includes('econnrefused') ||
      lowerMessage.includes('enotfound')
    ) {
      return PluginErrorType.CONNECTION_ERROR;
    }

    if (
      lowerMessage.includes('auth') ||
      lowerMessage.includes('unauthorized') ||
      lowerMessage.includes('invalid credentials') ||
      lowerMessage.includes('401')
    ) {
      return PluginErrorType.AUTHENTICATION_ERROR;
    }

    if (
      lowerMessage.includes('permission') ||
      lowerMessage.includes('forbidden') ||
      lowerMessage.includes('access denied') ||
      lowerMessage.includes('403')
    ) {
      return PluginErrorType.PERMISSION_ERROR;
    }

    if (lowerMessage.includes('not found') || lowerMessage.includes('404')) {
      return PluginErrorType.NOT_FOUND_ERROR;
    }

    if (lowerMessage.includes('conflict') || lowerMessage.includes('409')) {
      return PluginErrorType.CONFLICT_ERROR;
    }

    if (
      lowerMessage.includes('rate limit') ||
      lowerMessage.includes('too many requests') ||
      lowerMessage.includes('429')
    ) {
      return PluginErrorType.RATE_LIMIT_ERROR;
    }

    if (
      lowerMessage.includes('timeout') ||
      lowerMessage.includes('etimedout')
    ) {
      return PluginErrorType.TIMEOUT_ERROR;
    }

    if (
      lowerMessage.includes('validation') ||
      lowerMessage.includes('invalid') ||
      lowerMessage.includes('malformed') ||
      lowerMessage.includes('400')
    ) {
      return PluginErrorType.VALIDATION_ERROR;
    }

    if (
      lowerMessage.includes('configuration') ||
      lowerMessage.includes('config') ||
      lowerMessage.includes('setting')
    ) {
      return PluginErrorType.CONFIGURATION_ERROR;
    }

    if (lowerMessage.includes('sync') || lowerMessage.includes('synchroniz')) {
      return PluginErrorType.SYNC_ERROR;
    }

    return PluginErrorType.UNKNOWN_ERROR;
  }

  private static sanitizeErrorMessage(message: string): string {
    return message
      .replace(/password[=:]\s*[^\s]+/gi, 'password=***')
      .replace(/token[=:]\s*[^\s]+/gi, 'token=***')
      .replace(/key[=:]\s*[^\s]+/gi, 'key=***')
      .replace(/secret[=:]\s*[^\s]+/gi, 'secret=***')
      .trim();
  }
}
