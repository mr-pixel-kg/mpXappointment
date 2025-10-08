import { Injectable, Logger } from '@nestjs/common';
import { PluginConfigSchema } from '../interfaces/plugin.interface';

@Injectable()
export class PluginValidationService {
  private readonly logger = new Logger(PluginValidationService.name);

  validateConfig(
    config: Record<string, any>,
    schema: PluginConfigSchema,
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      if (schema.required && schema.type === 'object') {
        for (const requiredField of schema.required) {
          if (
            config[requiredField] === undefined ||
            config[requiredField] === null
          ) {
            errors.push(`Missing required field: ${requiredField}`);
          }
        }
      }

      if (schema.properties && schema.type === 'object') {
        for (const [key, fieldSchema] of Object.entries(schema.properties)) {
          const value = config[key];

          if (
            value === undefined &&
            (!schema.required || !schema.required.includes(key))
          ) {
            continue;
          }

          const fieldErrors = this.validateField(key, value, fieldSchema);
          errors.push(...fieldErrors);
        }
      }

      return {
        valid: errors.length === 0,
        errors,
      };
    } catch (error) {
      this.logger.error('Validation error', error.stack);
      return {
        valid: false,
        errors: [`Validation failed: ${error.message}`],
      };
    }
  }

  private validateField(
    fieldName: string,
    value: any,
    schema: PluginConfigSchema,
  ): string[] {
    const errors: string[] = [];

    const typeError = this.validateType(value, schema.type);
    if (typeError) {
      errors.push(`${fieldName}: ${typeError}`);
      return errors;
    }

    if (schema.enum && !schema.enum.includes(value)) {
      errors.push(`${fieldName}: must be one of [${schema.enum.join(', ')}]`);
    }

    if (schema.type === 'number') {
      if (schema.minimum !== undefined && value < schema.minimum) {
        errors.push(`${fieldName}: must be >= ${schema.minimum}`);
      }
      if (schema.maximum !== undefined && value > schema.maximum) {
        errors.push(`${fieldName}: must be <= ${schema.maximum}`);
      }
    }

    if (schema.type === 'string') {
      if (schema.pattern) {
        const regex = new RegExp(schema.pattern);
        if (!regex.test(value)) {
          errors.push(`${fieldName}: does not match pattern ${schema.pattern}`);
        }
      }
    }

    if (schema.type === 'array') {
      if (!Array.isArray(value)) {
        errors.push(`${fieldName}: must be an array`);
      } else if (schema.items) {
        value.forEach((item, index) => {
          const itemErrors = this.validateField(
            `${fieldName}[${index}]`,
            item,
            schema.items!,
          );
          errors.push(...itemErrors);
        });
      }
    }

    if (schema.type === 'object' && schema.properties) {
      if (typeof value !== 'object' || value === null) {
        errors.push(`${fieldName}: must be an object`);
      } else {
        for (const [key, nestedSchema] of Object.entries(schema.properties)) {
          if (value[key] !== undefined) {
            const nestedErrors = this.validateField(
              `${fieldName}.${key}`,
              value[key],
              nestedSchema,
            );
            errors.push(...nestedErrors);
          }
        }
      }
    }

    return errors;
  }

  private validateType(value: any, expectedType: string): string | null {
    const actualType = Array.isArray(value) ? 'array' : typeof value;

    const typeMatches = {
      string: actualType === 'string',
      number: actualType === 'number',
      boolean: actualType === 'boolean',
      array: actualType === 'array',
      object: actualType === 'object' && !Array.isArray(value),
    };

    if (!typeMatches[expectedType]) {
      return `expected type ${expectedType}, got ${actualType}`;
    }

    return null;
  }

  applyDefaults(
    config: Record<string, any>,
    schema: PluginConfigSchema,
  ): Record<string, any> {
    if (!schema.properties || schema.type !== 'object') {
      return config;
    }

    const withDefaults = { ...config };

    for (const [key, fieldSchema] of Object.entries(schema.properties)) {
      if (
        withDefaults[key] === undefined &&
        fieldSchema.default !== undefined
      ) {
        withDefaults[key] = fieldSchema.default;
      }
    }

    return withDefaults;
  }

  validateMetadata(metadata: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!metadata.id || typeof metadata.id !== 'string') {
      errors.push('Plugin ID is required and must be a string');
    }

    if (!metadata.name || typeof metadata.name !== 'string') {
      errors.push('Plugin name is required and must be a string');
    }

    if (!metadata.version || typeof metadata.version !== 'string') {
      errors.push('Plugin version is required and must be a string');
    }

    if (!metadata.description || typeof metadata.description !== 'string') {
      errors.push('Plugin description is required and must be a string');
    }

    if (!metadata.author || typeof metadata.author !== 'string') {
      errors.push('Plugin author is required and must be a string');
    }

    if (!metadata.capabilities || typeof metadata.capabilities !== 'object') {
      errors.push('Plugin capabilities are required and must be an object');
    }

    if (
      !Array.isArray(metadata.supportedScopes) ||
      metadata.supportedScopes.length === 0
    ) {
      errors.push(
        'Plugin must support at least one scope (organization, calendar, user)',
      );
    }

    if (!metadata.category || typeof metadata.category !== 'string') {
      errors.push('Plugin category is required and must be a string');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
