import { Injectable } from '@nestjs/common';
import { FormDefinitionDto } from '../dto/form-definition.dto';
import {
  FieldDto,
  FieldType,
  ValidationRuleDto,
  ValueSourceType,
} from '../dto/field.dto';
import { ValidationErrorDto } from '../dto/form-submission.dto';

@Injectable()
export class FormValidationService {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  validateSubmission(
    formDefinition: FormDefinitionDto,
    values: Record<string, any>,
  ): ValidationErrorDto[] {
    const errors: ValidationErrorDto[] = [];

    for (const step of formDefinition.steps) {
      for (const field of step.fields) {
        const fieldErrors = this.validateField(field, values[field.fieldId]);
        errors.push(...fieldErrors);
      }
    }

    return errors;
  }

  private validateField(field: FieldDto, value: any): ValidationErrorDto[] {
    const errors: ValidationErrorDto[] = [];

    if (field.required && this.isEmpty(value)) {
      errors.push({
        fieldId: field.fieldId,
        message: this.getRequiredMessage(field),
      });
      return errors;
    }

    if (this.isEmpty(value)) {
      return errors;
    }

    const typeErrors = this.validateFieldType(field, value);
    errors.push(...typeErrors);

    if (field.validation) {
      for (const rule of field.validation) {
        const ruleError = this.validateRule(field, value, rule);
        if (ruleError) {
          errors.push(ruleError);
        }
      }
    }

    return errors;
  }

  private validateFieldType(field: FieldDto, value: any): ValidationErrorDto[] {
    const errors: ValidationErrorDto[] = [];

    switch (field.type) {
      case FieldType.EMAIL:
        if (
          typeof value === 'string' &&
          !FormValidationService.EMAIL_REGEX.test(value)
        ) {
          errors.push({
            fieldId: field.fieldId,
            message: 'Invalid email format.',
          });
        }
        break;
      case FieldType.NUMBER:
        if (isNaN(Number(value))) {
          errors.push({
            fieldId: field.fieldId,
            message: 'Must be a valid number.',
          });
        }
        break;
      case FieldType.DROPDOWN:
        if (field.valueSource) {
          const dropdownError = this.validateDropdownValue(field, value);
          if (dropdownError) errors.push(dropdownError);
        }
        break;
      case FieldType.DATE:
        if (typeof value === 'string' && isNaN(Date.parse(value))) {
          errors.push({
            fieldId: field.fieldId,
            message: 'Invalid date format.',
          });
        }
        break;
      case FieldType.TIME:
        if (
          typeof value === 'string' &&
          !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)
        ) {
          errors.push({
            fieldId: field.fieldId,
            message: 'Invalid time format. Expected HH:MM.',
          });
        }
        break;
    }

    return errors;
  }

  private validateDropdownValue(
    field: FieldDto,
    value: any,
  ): ValidationErrorDto | null {
    if (!field.valueSource) return null;

    const { type, values } = field.valueSource;

    switch (type) {
      case ValueSourceType.STRING_ARRAY:
        if (!(values as string[]).includes(value)) {
          return {
            fieldId: field.fieldId,
            message: 'Invalid option selected.',
          };
        }
        break;

      case ValueSourceType.NUMBER_ARRAY: {
        const numValue = Number(value);
        if (isNaN(numValue) || !(values as number[]).includes(numValue)) {
          return {
            fieldId: field.fieldId,
            message: 'Invalid option selected.',
          };
        }
        break;
      }

      case ValueSourceType.LABEL_VALUE_ARRAY: {
        const labelValueArray = values as Array<{
          label: string;
          value: string | number;
        }>;
        if (!labelValueArray.some((option) => option.value === value)) {
          return {
            fieldId: field.fieldId,
            message: 'Invalid option selected.',
          };
        }
        break;
      }
    }

    return null;
  }

  private validateRule(
    field: FieldDto,
    value: any,
    rule: ValidationRuleDto,
  ): ValidationErrorDto | null {
    const stringValue = String(value || '');
    const numValue = Number(value);
    const error = { fieldId: field.fieldId, message: rule.message };

    switch (rule.rule) {
      case 'required':
        return rule.value === true && this.isEmpty(value) ? error : null;
      case 'minLength':
        return stringValue.length < rule.value ? error : null;
      case 'maxLength':
        return stringValue.length > rule.value ? error : null;
      case 'min':
        return !isNaN(numValue) && numValue < rule.value ? error : null;
      case 'max':
        return !isNaN(numValue) && numValue > rule.value ? error : null;
      case 'pattern':
        return !new RegExp(rule.value).test(stringValue) ? error : null;
      case 'email':
        return rule.value === true &&
          !FormValidationService.EMAIL_REGEX.test(stringValue)
          ? error
          : null;
      default:
        return null;
    }
  }

  private isEmpty(value: any): boolean {
    return (
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0)
    );
  }

  private getRequiredMessage(field: FieldDto): string {
    const requiredRule = field.validation?.find(
      (rule) => rule.rule === 'required',
    );
    if (requiredRule) {
      return requiredRule.message;
    }

    return `${field.label} is required.`;
  }
}
