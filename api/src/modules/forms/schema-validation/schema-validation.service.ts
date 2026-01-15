import { Injectable } from '@nestjs/common';

import {
  FIELD_TYPES,
  isLayoutElement,
  type FormField,
  type FormSchema,
  type ValidationError,
  type ValidationResult,
} from './form-schema.types';

@Injectable()
export class SchemaValidationService {
  private readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  validateSubmission(schema: FormSchema, data: Record<string, unknown>): ValidationResult {
    const errors: ValidationError[] = [];

    for (const step of schema.steps) {
      if (!step.fields || step.fields.length === 0) continue;

      for (const field of step.fields) {
        if (isLayoutElement(field.type)) continue;

        const fieldErrors = this.validateField(field, data[field.id]);
        errors.push(...fieldErrors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  private validateField(field: FormField, value: unknown): ValidationError[] {
    const errors: ValidationError[] = [];

    if (field.required && this.isEmpty(value)) {
      errors.push({
        fieldId: field.id,
        message: `${field.label} is required`,
      });
      return errors;
    }

    if (this.isEmpty(value)) return errors;

    switch (field.type) {
      case FIELD_TYPES.EMAIL:
        if (typeof value === 'string' && !this.isValidEmail(value)) {
          errors.push({
            fieldId: field.id,
            message: 'Invalid email format',
          });
        }
        break;

      case FIELD_TYPES.SELECT:
      case FIELD_TYPES.RADIO:
        if (field.options && field.options.length > 0) {
          const optionError = this.validateOption(field, value);
          if (optionError) errors.push(optionError);
        }
        break;

      case FIELD_TYPES.MULTISELECT:
      case FIELD_TYPES.CHECKBOX:
        if (field.options && field.options.length > 0 && Array.isArray(value)) {
          const optionError = this.validateMultipleOptions(field, value);
          if (optionError) errors.push(optionError);
        }
        break;
    }

    if (field.validation) {
      const validationErrors = this.validateFieldRules(field, value);
      errors.push(...validationErrors);
    }

    return errors;
  }

  private validateOption(field: FormField, value: unknown): ValidationError | null {
    if (!field.options) return null;

    const validValues = field.options.map((o) => o.value);
    if (!validValues.includes(String(value))) {
      return {
        fieldId: field.id,
        message: `Invalid option for ${field.label}`,
      };
    }
    return null;
  }

  private validateMultipleOptions(field: FormField, values: unknown[]): ValidationError | null {
    if (!field.options) return null;

    const validValues = field.options.map((o) => o.value);
    const invalidValues = values.filter((v) => !validValues.includes(String(v)));

    if (invalidValues.length > 0) {
      return {
        fieldId: field.id,
        message: `Invalid option(s) for ${field.label}`,
      };
    }
    return null;
  }

  private validateFieldRules(field: FormField, value: unknown): ValidationError[] {
    const errors: ValidationError[] = [];
    const validation = field.validation;

    if (!validation) return errors;

    if (typeof value === 'string') {
      if (validation.minLength !== undefined && value.length < validation.minLength) {
        errors.push({
          fieldId: field.id,
          message:
            validation.customError ||
            `${field.label} must be at least ${validation.minLength} characters`,
        });
      }

      if (validation.maxLength !== undefined && value.length > validation.maxLength) {
        errors.push({
          fieldId: field.id,
          message:
            validation.customError ||
            `${field.label} must be at most ${validation.maxLength} characters`,
        });
      }

      if (validation.pattern) {
        const regex = new RegExp(validation.pattern);
        if (!regex.test(value)) {
          errors.push({
            fieldId: field.id,
            message: validation.customError || `Invalid format for ${field.label}`,
          });
        }
      }
    }

    if (typeof value === 'number') {
      if (validation.min !== undefined && value < validation.min) {
        errors.push({
          fieldId: field.id,
          message: validation.customError || `${field.label} must be at least ${validation.min}`,
        });
      }

      if (validation.max !== undefined && value > validation.max) {
        errors.push({
          fieldId: field.id,
          message: validation.customError || `${field.label} must be at most ${validation.max}`,
        });
      }
    }

    return errors;
  }

  private isEmpty(value: unknown): boolean {
    if (value === undefined || value === null || value === '') return true;
    if (Array.isArray(value) && value.length === 0) return true;
    return false;
  }

  private isValidEmail(email: string): boolean {
    return this.EMAIL_REGEX.test(email);
  }
}
