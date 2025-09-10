import { PluginConfiguration } from '../../../interfaces/plugin.interface';
import { KerioConfig, KerioSettings } from '../types/kerio.types';

export class KerioValidator {
  static validateRuntimeConfig(config: PluginConfiguration): {
    isValid: boolean;
    config?: KerioConfig;
    error?: string;
  } {
    if (!config.credentials.username) {
      return { isValid: false, error: 'Username is required' };
    }

    if (!config.credentials.password) {
      return { isValid: false, error: 'Password is required' };
    }

    if (!config.credentials.serverUrl) {
      return { isValid: false, error: 'Server URL is required' };
    }

    const urlValidation = this.validateServerUrl(config.credentials.serverUrl);
    if (!urlValidation.isValid) {
      return { isValid: false, error: urlValidation.error };
    }

    const kerioConfig: KerioConfig = {
      username: config.credentials.username,
      password: config.credentials.password,
      serverUrl: this.normalizeServerUrl(config.credentials.serverUrl),
      timeout: config.settings.timeout || 30000,
      maxRetries: config.settings.maxRetries || 3,
    };

    return { isValid: true, config: kerioConfig };
  }

  static validateSettings(settings: Record<string, any>): {
    isValid: boolean;
    settings?: KerioSettings;
    error?: string;
  } {
    const kerioSettings: KerioSettings = {
      targetMailbox: settings.targetMailbox,
      conflictResolution: settings.conflictResolution || 'skip',
      customUserAgent: settings.customUserAgent,
    };

    if (settings.targetMailbox && !this.isValidEmail(settings.targetMailbox)) {
      return { isValid: false, error: 'Target mailbox must be a valid email' };
    }

    return { isValid: true, settings: kerioSettings };
  }

  private static validateServerUrl(url: string): {
    isValid: boolean;
    error?: string;
  } {
    try {
      const parsedUrl = new URL(url);

      if (!['https:', 'http:'].includes(parsedUrl.protocol)) {
        return {
          isValid: false,
          error: 'Server URL must use HTTP or HTTPS protocol',
        };
      }

      if (!parsedUrl.hostname) {
        return {
          isValid: false,
          error: 'Server URL must have a valid hostname',
        };
      }

      return { isValid: true };
    } catch {
      return { isValid: false, error: 'Server URL must be a valid URL' };
    }
  }

  private static normalizeServerUrl(url: string): string {
    const parsedUrl = new URL(url);
    if (parsedUrl.pathname === '/' || parsedUrl.pathname === '') {
      parsedUrl.pathname = '/EWS/Exchange.asmx';
    }
    return parsedUrl.toString();
  }

  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
