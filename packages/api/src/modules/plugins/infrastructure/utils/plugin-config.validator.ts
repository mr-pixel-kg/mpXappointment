import { BadRequestException } from '@nestjs/common';
import type { ConfigField } from '../interfaces/plugin.interface';

export interface ConfigValidationError {
  field: string;
  message: string;
}

export function validatePluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): ConfigValidationError[] {
  const errors: ConfigValidationError[] = [];

  for (const [key, field] of Object.entries(schema)) {
    if (field.hidden) continue;
    if (field.type === 'oauth') continue;
    if (field.visibleWhen) {
      const allMatch = Object.entries(field.visibleWhen).every(
        ([depKey, depValue]) => config[depKey] === depValue,
      );
      if (!allMatch) continue;
    }

    const value = config[key];
    const isEmpty = value === undefined || value === null || value === '';

    if (field.required && isEmpty) {
      errors.push({ field: key, message: `${field.label ?? key} is required` });
      continue;
    }

    if (isEmpty) continue;

    switch (field.type) {
      case 'number':
      case 'slider':
      case 'stepper': {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push({ field: key, message: `${field.label ?? key} must be a number` });
          break;
        }
        if (field.min !== undefined && num < field.min) {
          errors.push({
            field: key,
            message: `${field.label ?? key} must be at least ${field.min}`,
          });
        }
        if (field.max !== undefined && num > field.max) {
          errors.push({
            field: key,
            message: `${field.label ?? key} must be at most ${field.max}`,
          });
        }
        break;
      }
      case 'boolean':
      case 'checkbox': {
        if (typeof value !== 'boolean') {
          errors.push({ field: key, message: `${field.label ?? key} must be a boolean` });
        }
        break;
      }
      case 'enum':
      case 'radio': {
        if (field.options && !field.allowCustomValue && !field.dynamicOptions) {
          const validValues = field.options.map((o) => o.value);
          const isPrimitive =
            typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
          if (!isPrimitive || !validValues.includes(String(value))) {
            errors.push({
              field: key,
              message: `${field.label ?? key} must be one of: ${validValues.join(', ')}`,
            });
          }
        }
        break;
      }
      case 'string':
      case 'template':
      case 'textarea': {
        if (typeof value !== 'string') {
          errors.push({ field: key, message: `${field.label ?? key} must be a string` });
        }
        break;
      }
      case 'url': {
        if (typeof value !== 'string') {
          errors.push({ field: key, message: `${field.label ?? key} must be a string` });
        } else {
          try {
            new URL(value);
          } catch {
            errors.push({ field: key, message: `${field.label ?? key} must be a valid URL` });
          }
        }
        break;
      }
    }
  }

  return errors;
}

export function assertValidPluginConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown>,
): void {
  const errors = validatePluginConfig(schema, config);
  if (errors.length === 0) return;

  throw new BadRequestException({
    message: 'Plugin configuration is invalid',
    errors: errors.reduce<Record<string, string>>(
      (acc, e) => ({ ...acc, [e.field]: e.message }),
      {},
    ),
  });
}
