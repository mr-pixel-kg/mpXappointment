export const FormFieldType = {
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

export type FormFieldType = (typeof FormFieldType)[keyof typeof FormFieldType];

export const TemplateStepType = {
  DATE_TIME_SELECT: 'DateTimeSelect',
  DATE_RANGE_SELECT: 'DateRangeSelect',
  CONTACT_INFO: 'ContactInfo',
  SUMMARY: 'Summary',
} as const;

export type TemplateStepType = (typeof TemplateStepType)[keyof typeof TemplateStepType];

export const FormStepType = {
  CUSTOM: 'custom',
  TEMPLATE: 'template',
} as const;

export type FormStepType = (typeof FormStepType)[keyof typeof FormStepType];

export const RatingType = {
  STARS: 'stars',
  NUMBERS: 'numbers',
  SMILEYS: 'smileys',
} as const;

export type RatingType = (typeof RatingType)[keyof typeof RatingType];

export const ConditionOperator = {
  EQUALS: 'equals',
  NOT_EQUALS: 'notEquals',
  GREATER_THAN: 'greaterThan',
  LESS_THAN: 'lessThan',
  GREATER_OR_EQUAL: 'greaterOrEqual',
  LESS_OR_EQUAL: 'lessOrEqual',
  EMPTY: 'empty',
  NOT_EMPTY: 'notEmpty',
  CONTAINS: 'contains',
  NOT_CONTAINS: 'notContains',
} as const;

export type ConditionOperator = (typeof ConditionOperator)[keyof typeof ConditionOperator];

export const ConditionLogic = {
  AND: 'and',
  OR: 'or',
} as const;

export type ConditionLogic = (typeof ConditionLogic)[keyof typeof ConditionLogic];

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
  minDate?: string;
  maxDate?: string;
  minItems?: number;
  maxItems?: number;
}

export interface ConditionRule {
  fieldId: string;
  operator: ConditionOperator;
  value?: string | number | boolean;
}

export interface ConditionGroup {
  logic: ConditionLogic;
  rules: ConditionRule[];
}

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  requiredIf?: ConditionGroup;
  visible?: boolean;
  visibleIf?: ConditionGroup;
  defaultValue?: unknown;
  validation?: FieldValidation;
  options?: FieldOption[];
  columns?: number;
  allowOther?: boolean;
  rateMin?: number;
  rateMax?: number;
  rateType?: RatingType;
  accept?: string;
  maxFileSize?: number;
  maxFiles?: number;
  content?: string;
}

export interface DateTimeSelectConfig {
  defaultDuration?: number;
  allowedDurations?: number[];
  lookaheadDays?: number;
  workingHoursStart?: number;
  workingHoursEnd?: number;
}

export const DateRangeSpanMode = {
  UNIT: 'unit',
  FIXED: 'fixed',
  FLEXIBLE: 'flexible',
} as const;

export type DateRangeSpanMode = (typeof DateRangeSpanMode)[keyof typeof DateRangeSpanMode];

export const DateRangeUnit = {
  WEEK: 'week',
  MONTH: 'month',
  YEAR: 'year',
} as const;

export type DateRangeUnit = (typeof DateRangeUnit)[keyof typeof DateRangeUnit];

export interface DateRangeSelectConfig {
  spanMode?: DateRangeSpanMode;
  unit?: DateRangeUnit;
  fixedDays?: number;
  minDays?: number;
  maxDays?: number;
  lookaheadDays?: number;
  weekStartsOn?: number;
}

export interface ContactInfoConfig {
  showPhone?: boolean;
  requirePhone?: boolean;
  phoneEnabled?: boolean;
  salutationEnabled?: boolean;
  companyEnabled?: boolean;
  job_titleEnabled?: boolean;
  websiteEnabled?: boolean;
  streetEnabled?: boolean;
  postal_codeEnabled?: boolean;
  cityEnabled?: boolean;
  countryEnabled?: boolean;
  notesEnabled?: boolean;
}

export interface SummaryConfig {
  showCustomFields?: boolean;
}

export type TemplateStepConfigData =
  | DateTimeSelectConfig
  | DateRangeSelectConfig
  | ContactInfoConfig
  | SummaryConfig;

export interface FormStep {
  id: string;
  type: FormStepType;
  templateType?: TemplateStepType;
  templateConfig?: TemplateStepConfigData;
  title: string;
  description?: string;
  visibleIf?: ConditionGroup;
  fields?: FormField[];
  calendarId?: string;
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
