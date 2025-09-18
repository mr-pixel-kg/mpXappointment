import { Injectable } from '@nestjs/common';
import { Form } from '../entities/form.entity';
import { FormStep } from '../entities/form-step.entity';
import { FormField } from '../entities/form-field.entity';
import { FieldType } from '../enums/field-type.enum';
import { TemplateService } from './template.service';

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  step?: string;
}

@Injectable()
export class FormValidationService {
  constructor(private readonly templateService: TemplateService) {}

  validateSubmission(form: Form, data: any[]): ValidationResult {
    const errors: ValidationError[] = [];

    const expandedSteps = this.getExpandedSteps(form.steps);

    for (const step of expandedSteps) {
      const stepData = data[step.stepOrder] || {};

      for (const field of step.fields) {
        const fieldValue = stepData[field.name];
        const fieldErrors = this.validateField(field, fieldValue, step.title);
        errors.push(...fieldErrors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  private getExpandedSteps(steps: FormStep[]): FormStep[] {
    const expandedSteps: FormStep[] = [];

    for (const step of steps) {
      if (step.template) {
        const expandedStepDto = this.templateService.expandTemplateStep({
          title: step.title,
          description: step.description,
          template: step.template,
          config: step.config,
        });

        const expandedStep: FormStep = {
          ...step,
          fields:
            expandedStepDto.fields?.map((fieldDto, index) => ({
              id: `temp-${step.id}-${index}`,
              stepId: step.id,
              step: step,
              fieldOrder: index,
              name: fieldDto.name,
              label: fieldDto.label,
              type: fieldDto.type,
              required: fieldDto.required || false,
              options: fieldDto.options,
              defaultValue: fieldDto.defaultValue,
              createdAt: new Date(),
              updatedAt: new Date(),
            })) || [],
        };

        expandedSteps.push(expandedStep);
      } else {
        expandedSteps.push(step);
      }
    }

    return expandedSteps;
  }

  private validateField(
    field: FormField,
    value: any,
    stepTitle?: string,
  ): ValidationError[] {
    const errors: ValidationError[] = [];

    if (field.required && this.isEmpty(value)) {
      errors.push({
        field: field.name,
        message: `${field.label} is required`,
        step: stepTitle,
      });
      return errors; 
    }

    if (this.isEmpty(value)) {
      return errors;
    }

    switch (field.type) {
      case FieldType.EMAIL:
        if (!this.isValidEmail(value)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid email address`,
            step: stepTitle,
          });
        }
        break;

      case FieldType.NUMBER:
        if (!this.isValidNumber(value)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid number`,
            step: stepTitle,
          });
        }
        break;

      case FieldType.DATE:
        if (!this.isValidDate(value)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid date`,
            step: stepTitle,
          });
        }
        break;

      case FieldType.TIME:
        if (!this.isValidTime(value)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid time`,
            step: stepTitle,
          });
        }
        break;

      case FieldType.DATETIME:
        if (!this.isValidDateTime(value)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid date and time`,
            step: stepTitle,
          });
        }
        break;

      case FieldType.SELECT:
      case FieldType.RADIO:
        if (field.options && !this.isValidOption(value, field.options)) {
          if (field.name === 'duration' && typeof value === 'number') {
            if (value <= 0 || value > 480) {
              errors.push({
                field: field.name,
                message: `${field.label} must be between 1 and 480 minutes`,
                step: stepTitle,
              });
            }
          } else {
            errors.push({
              field: field.name,
              message: `${field.label} must be one of the available options`,
              step: stepTitle,
            });
          }
        }
        break;

      case FieldType.CHECKBOX:
        if (field.options) {
          if (
            !Array.isArray(value) ||
            !this.areValidOptions(value, field.options)
          ) {
            errors.push({
              field: field.name,
              message: `${field.label} must contain valid options only`,
              step: stepTitle,
            });
          }
        } else {
          if (typeof value !== 'boolean') {
            errors.push({
              field: field.name,
              message: `${field.label} must be true or false`,
              step: stepTitle,
            });
          }
        }
        break;

      case FieldType.SWITCH:
        if (typeof value !== 'boolean') {
          errors.push({
            field: field.name,
            message: `${field.label} must be true or false`,
            step: stepTitle,
          });
        }
        break;
    }

    return errors;
  }

  private isEmpty(value: any): boolean {
    return value === undefined || value === null || value === '';
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
  }

  private isValidNumber(value: any): boolean {
    return !isNaN(parseFloat(value)) && isFinite(value);
  }

  private isValidDate(value: any): boolean {
    if (typeof value === 'string') {
      const date = new Date(value);
      return !isNaN(date.getTime());
    }

    if (typeof value === 'object' && value !== null) {
      const { year, month, day } = value;
      if (
        typeof year === 'number' &&
        typeof month === 'number' &&
        typeof day === 'number'
      ) {
        const date = new Date(year, month - 1, day); 
        return (
          !isNaN(date.getTime()) &&
          date.getFullYear() === year &&
          date.getMonth() === month - 1 &&
          date.getDate() === day
        );
      }
    }

    return false;
  }

  private isValidTime(timeString: string): boolean {
    if (typeof timeString !== 'string') return false;
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(timeString);
  }

  private isValidDateTime(dateTimeString: string): boolean {
    if (typeof dateTimeString !== 'string') return false;
    const dateTime = new Date(dateTimeString);
    return !isNaN(dateTime.getTime());
  }

  private isValidOption(value: any, options: any[]): boolean {
    if (!Array.isArray(options)) return true;

    return options.some((option) => {
      if (typeof option === 'string') {
        return option === value;
      }
      if (typeof option === 'object' && option.value !== undefined) {
        return option.value === value;
      }
      return false;
    });
  }

  private areValidOptions(values: any[], options: any[]): boolean {
    if (!Array.isArray(values) || !Array.isArray(options)) return false;

    return values.every((value) => this.isValidOption(value, options));
  }
}
