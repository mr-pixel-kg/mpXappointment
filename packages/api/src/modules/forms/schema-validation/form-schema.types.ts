export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  customError?: string;
}

export interface FormField {
  id: string;
  type: string;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: unknown;
  validation?: FieldValidation;
  options?: FieldOption[];
}

export interface FormStep {
  id: string;
  type: 'custom' | 'template';
  templateType?: string;
  templateConfig?: Record<string, unknown>;
  title: string;
  description?: string;
  fields?: FormField[];
}

export interface FormSchemaSettings {
  showProgressBar?: boolean;
  showStepTitles?: boolean;
  allowStepNavigation?: boolean;
}

export interface FormSchema {
  steps: FormStep[];
  settings?: FormSchemaSettings;
}

export interface ValidationError {
  fieldId: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export const FIELD_TYPES = {
  TEXT: 'text',
  EMAIL: 'email',
  PHONE: 'phone',
  NUMBER: 'number',
  TEXTAREA: 'textarea',
  SELECT: 'select',
  MULTISELECT: 'multiselect',
  RADIO: 'radio',
  CHECKBOX: 'checkbox',
  RATING: 'rating',
  DATE: 'date',
  TIME: 'time',
  DATETIME: 'datetime',
  HEADING: 'heading',
  PARAGRAPH: 'paragraph',
  DIVIDER: 'divider',
} as const;

export const LAYOUT_FIELD_TYPES = [FIELD_TYPES.HEADING, FIELD_TYPES.PARAGRAPH, FIELD_TYPES.DIVIDER];

export function isLayoutElement(type: string): boolean {
  return LAYOUT_FIELD_TYPES.includes(type as (typeof LAYOUT_FIELD_TYPES)[number]);
}
