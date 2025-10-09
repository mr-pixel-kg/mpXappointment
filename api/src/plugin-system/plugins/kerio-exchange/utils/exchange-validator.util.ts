export class ExchangeValidator {
  static validateBaseConfig(config: Record<string, any>): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!config.username || typeof config.username !== 'string') {
      errors.push('Username is required and must be a valid string');
    }

    if (!config.password || typeof config.password !== 'string') {
      errors.push('Password is required and must be a valid string');
    }

    if (!config.serverUrl || typeof config.serverUrl !== 'string') {
      errors.push('Server URL is required and must be a valid string');
    } else {
      const urlValidation = this.validateServerUrl(config.serverUrl);
      if (!urlValidation.valid) {
        errors.push(urlValidation.error || 'Invalid server URL');
      }
    }

    if (config.timeout !== undefined) {
      if (
        typeof config.timeout !== 'number' ||
        config.timeout < 5000 ||
        config.timeout > 120000
      ) {
        errors.push('Timeout must be a number between 5000 and 120000');
      }
    }

    if (config.maxRetries !== undefined) {
      if (
        typeof config.maxRetries !== 'number' ||
        config.maxRetries < 0 ||
        config.maxRetries > 10
      ) {
        errors.push('Max retries must be a number between 0 and 10');
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  static validateScopedConfig(config: Record<string, any>): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (
      config.targetMailbox !== undefined &&
      !this.isValidEmail(config.targetMailbox)
    ) {
      errors.push('Target mailbox must be a valid email address');
    }

    if (config.conflictResolution !== undefined) {
      const validOptions = ['ignore', 'error'];
      if (!validOptions.includes(config.conflictResolution)) {
        errors.push(
          `Conflict resolution must be one of: ${validOptions.join(', ')}`,
        );
      }
    }

    if (config.syncInterval !== undefined) {
      if (
        typeof config.syncInterval !== 'number' ||
        config.syncInterval < 5 ||
        config.syncInterval > 1440
      ) {
        errors.push(
          'Sync interval must be a number between 5 and 1440 minutes',
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  static validateServerUrl(url: string): { valid: boolean; error?: string } {
    try {
      const parsedUrl = new URL(url);

      if (!['https:', 'http:'].includes(parsedUrl.protocol)) {
        return {
          valid: false,
          error: 'Server URL must use HTTP or HTTPS protocol',
        };
      }

      if (!parsedUrl.hostname) {
        return {
          valid: false,
          error: 'Server URL must have a valid hostname',
        };
      }

      return { valid: true };
    } catch {
      return { valid: false, error: 'Server URL must be a valid URL' };
    }
  }

  static normalizeServerUrl(url: string): string {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.pathname === '/' || parsedUrl.pathname === '') {
        parsedUrl.pathname = '/EWS/Exchange.asmx';
      }
      return parsedUrl.toString();
    } catch {
      return url;
    }
  }

  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static validateExternalId(externalId: string | undefined): boolean {
    return !!(
      externalId &&
      typeof externalId === 'string' &&
      externalId.trim().length > 0
    );
  }
}
