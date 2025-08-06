import { Logger } from '@nestjs/common';
import {
  PluginConfiguration,
  ValidationResult,
} from '../interfaces/plugin.interface';

export class PluginValidationUtil {
  private static readonly logger = new Logger(PluginValidationUtil.name);

  static validatePluginConfiguration(
    config: PluginConfiguration,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!config.organizationId || typeof config.organizationId !== 'string') {
      errors.push('Organization ID is required and must be a string');
    }

    if (!config.credentials || typeof config.credentials !== 'object') {
      errors.push('Credentials are required and must be an object');
    }

    if (!config.settings || typeof config.settings !== 'object') {
      errors.push('Settings are required and must be an object');
    }

    if (config.organizationId && !this.isValidUUID(config.organizationId)) {
      errors.push('Organization ID must be a valid UUID');
    }

    if (config.settings) {
      const sensitiveFields = ['password', 'token', 'key', 'secret', 'auth'];
      for (const field of sensitiveFields) {
        if (this.hasFieldRecursive(config.settings, field)) {
          warnings.push(
            `Potentially sensitive field '${field}' found in settings. Consider moving to credentials.`,
          );
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateDateRange(fromDate: Date, toDate: Date): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!(fromDate instanceof Date) || isNaN(fromDate.getTime())) {
      errors.push('fromDate must be a valid Date object');
    }
    if (!(toDate instanceof Date) || isNaN(toDate.getTime())) {
      errors.push('toDate must be a valid Date object');
    }

    if (fromDate && toDate && fromDate >= toDate) {
      errors.push('fromDate must be before toDate');
    }

    const now = new Date();
    const maxFutureDate = new Date();
    maxFutureDate.setFullYear(now.getFullYear() + 2);

    if (toDate > maxFutureDate) {
      warnings.push('toDate is more than 2 years in the future');
    }

    const daysDiff =
      Math.abs(toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff > 365) {
      warnings.push(
        'Date range spans more than 365 days, which may impact performance',
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private static isValidUUID(uuid: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  private static hasFieldRecursive(obj: any, fieldName: string): boolean {
    if (typeof obj !== 'object' || obj === null) {
      return false;
    }

    if (Object.prototype.hasOwnProperty.call(obj, fieldName)) {
      return true;
    }

    for (const key in obj) {
      if (this.hasFieldRecursive(obj[key], fieldName)) {
        return true;
      }
    }

    return false;
  }
}
