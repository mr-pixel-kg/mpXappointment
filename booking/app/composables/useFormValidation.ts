import type { Ref } from 'vue';
import {
  FormFieldType,
  FormStepType,
  TemplateStepType,
  type FormField,
  type FormStep,
  type ConditionGroup,
} from '~/types';
import { EMAIL_REGEX, isLayoutElement } from '~/components/forms/render/utils';

type TranslateFunction = (key: string, params?: Record<string, unknown>) => string;
type ConditionEvaluator = (condition: ConditionGroup | undefined) => boolean;

export interface FormValidation {
  errors: Ref<Record<string, string>>;
  validateField: (field: FormField) => boolean;
  validateStep: (step: FormStep) => boolean;
  clearError: (fieldId: string) => void;
  clearAllErrors: () => void;
}

export function useFormValidation(
  values: Ref<Record<string, unknown>>,
  t: TranslateFunction,
  evaluateCondition: ConditionEvaluator,
): FormValidation {
  const errors = ref<Record<string, string>>({});

  function isFieldRequired(field: FormField): boolean {
    if (field.required) return true;
    if (field.requiredIf) {
      return evaluateCondition(field.requiredIf);
    }
    return false;
  }

  function validateField(field: FormField): boolean {
    const value = values.value[field.id];

    if (isFieldRequired(field)) {
      if (
        value === undefined ||
        value === null ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      ) {
        errors.value[field.id] = t('forms.render.validation.required');
        return false;
      }
    }

    if (value === undefined || value === null || value === '') return true;

    if (typeof value === 'string' && field.validation) {
      if (field.validation.minLength && value.length < field.validation.minLength) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.minLength', { min: field.validation.minLength });
        return false;
      }
      if (field.validation.maxLength && value.length > field.validation.maxLength) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.maxLength', { max: field.validation.maxLength });
        return false;
      }
      if (field.validation.pattern) {
        const regex = new RegExp(field.validation.pattern);
        if (!regex.test(value)) {
          errors.value[field.id] =
            field.validation.customError || t('forms.render.validation.pattern');
          return false;
        }
      }
    }

    if (typeof value === 'number' && field.validation) {
      if (field.validation.min !== undefined && value < field.validation.min) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.min', { min: field.validation.min });
        return false;
      }
      if (field.validation.max !== undefined && value > field.validation.max) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.max', { max: field.validation.max });
        return false;
      }
    }

    if (field.type === FormFieldType.RATING && typeof value === 'number') {
      const rateMin = field.rateMin ?? 1;
      const rateMax = field.rateMax ?? 5;
      if (value < rateMin || value > rateMax) {
        errors.value[field.id] = t('forms.render.validation.ratingRange', {
          min: rateMin,
          max: rateMax,
        });
        return false;
      }
    }

    if (Array.isArray(value) && field.validation) {
      if (field.validation.minItems !== undefined && value.length < field.validation.minItems) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.minItems', { min: field.validation.minItems });
        return false;
      }
      if (field.validation.maxItems !== undefined && value.length > field.validation.maxItems) {
        errors.value[field.id] =
          field.validation.customError ||
          t('forms.render.validation.maxItems', { max: field.validation.maxItems });
        return false;
      }
    }

    if (
      (field.type === FormFieldType.DATE || field.type === FormFieldType.DATETIME) &&
      typeof value === 'string' &&
      field.validation
    ) {
      const dateValue = new Date(value);
      if (!isNaN(dateValue.getTime())) {
        if (field.validation.minDate) {
          const minDate = new Date(field.validation.minDate);
          if (!isNaN(minDate.getTime()) && dateValue < minDate) {
            errors.value[field.id] =
              field.validation.customError || t('forms.render.validation.minDate');
            return false;
          }
        }
        if (field.validation.maxDate) {
          const maxDate = new Date(field.validation.maxDate);
          if (!isNaN(maxDate.getTime()) && dateValue > maxDate) {
            errors.value[field.id] =
              field.validation.customError || t('forms.render.validation.maxDate');
            return false;
          }
        }
      }
    }

    if (field.type === FormFieldType.EMAIL && typeof value === 'string') {
      if (!EMAIL_REGEX.test(value)) {
        errors.value[field.id] = t('forms.render.validation.email');
        return false;
      }
    }

    if (field.options && field.options.length > 0 && value !== undefined && value !== null) {
      const validValues = field.options.map((o) => o.value);
      if (Array.isArray(value)) {
        const invalidValues = value.filter((v) => !validValues.includes(String(v)));
        if (invalidValues.length > 0) {
          errors.value[field.id] = t('forms.render.validation.invalidOption');
          return false;
        }
      } else {
        if (!validValues.includes(String(value))) {
          errors.value[field.id] = t('forms.render.validation.invalidOption');
          return false;
        }
      }
    }

    return true;
  }

  function validateStep(step: FormStep): boolean {
    errors.value = {};

    if (!step) return true;

    let isValid = true;

    if (step.fields && step.fields.length > 0) {
      for (const field of step.fields) {
        if (isLayoutElement(field.type as FormFieldType)) continue;

        if (step.type === FormStepType.CUSTOM) {
          if (field.visible === false) continue;
          if (field.visibleIf && !evaluateCondition(field.visibleIf)) continue;
        }

        if (!validateField(field)) {
          isValid = false;
        }
      }
    }

    if (step.type === FormStepType.TEMPLATE && step.templateType === TemplateStepType.SUMMARY) {
      return true;
    }

    return isValid;
  }

  function clearError(fieldId: string): void {
    if (errors.value[fieldId]) {
      const { [fieldId]: _, ...rest } = errors.value;
      errors.value = rest;
    }
  }

  function clearAllErrors(): void {
    errors.value = {};
  }

  return { errors, validateField, validateStep, clearError, clearAllErrors };
}
