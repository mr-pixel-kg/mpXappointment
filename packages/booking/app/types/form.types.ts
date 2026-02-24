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

export interface ContactInfoConfig {
  showPhone?: boolean;
  requirePhone?: boolean;
}

export interface SummaryConfig {
  showCustomFields?: boolean;
}

export type TemplateStepConfigData = DateTimeSelectConfig | ContactInfoConfig | SummaryConfig;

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

export interface FieldTypeConfig {
  value: FormFieldType;
  labelKey: string;
  icon: string;
  category: 'text' | 'choice' | 'datetime' | 'layout';
  hasPlaceholder: boolean;
  hasOptions: boolean;
  hasValidation: boolean;
  isLayoutElement: boolean;
}

export const FIELD_TYPE_CONFIG: Record<FormFieldType, FieldTypeConfig> = {
  [FormFieldType.TEXT]: {
    value: FormFieldType.TEXT,
    labelKey: 'forms.builder.fieldTypes.text',
    icon: 'Type',
    category: 'text',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.EMAIL]: {
    value: FormFieldType.EMAIL,
    labelKey: 'forms.builder.fieldTypes.email',
    icon: 'Mail',
    category: 'text',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.PHONE]: {
    value: FormFieldType.PHONE,
    labelKey: 'forms.builder.fieldTypes.phone',
    icon: 'Phone',
    category: 'text',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.NUMBER]: {
    value: FormFieldType.NUMBER,
    labelKey: 'forms.builder.fieldTypes.number',
    icon: 'Hash',
    category: 'text',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.TEXTAREA]: {
    value: FormFieldType.TEXTAREA,
    labelKey: 'forms.builder.fieldTypes.textarea',
    icon: 'AlignLeft',
    category: 'text',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.SELECT]: {
    value: FormFieldType.SELECT,
    labelKey: 'forms.builder.fieldTypes.select',
    icon: 'ChevronDown',
    category: 'choice',
    hasPlaceholder: true,
    hasOptions: true,
    hasValidation: false,
    isLayoutElement: false,
  },
  [FormFieldType.MULTISELECT]: {
    value: FormFieldType.MULTISELECT,
    labelKey: 'forms.builder.fieldTypes.multiselect',
    icon: 'ListChecks',
    category: 'choice',
    hasPlaceholder: true,
    hasOptions: true,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.RADIO]: {
    value: FormFieldType.RADIO,
    labelKey: 'forms.builder.fieldTypes.radio',
    icon: 'Circle',
    category: 'choice',
    hasPlaceholder: false,
    hasOptions: true,
    hasValidation: false,
    isLayoutElement: false,
  },
  [FormFieldType.CHECKBOX]: {
    value: FormFieldType.CHECKBOX,
    labelKey: 'forms.builder.fieldTypes.checkbox',
    icon: 'CheckSquare',
    category: 'choice',
    hasPlaceholder: false,
    hasOptions: true,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.RATING]: {
    value: FormFieldType.RATING,
    labelKey: 'forms.builder.fieldTypes.rating',
    icon: 'Star',
    category: 'choice',
    hasPlaceholder: false,
    hasOptions: false,
    hasValidation: false,
    isLayoutElement: false,
  },
  [FormFieldType.DATE]: {
    value: FormFieldType.DATE,
    labelKey: 'forms.builder.fieldTypes.date',
    icon: 'Calendar',
    category: 'datetime',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.TIME]: {
    value: FormFieldType.TIME,
    labelKey: 'forms.builder.fieldTypes.time',
    icon: 'Clock',
    category: 'datetime',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.DATETIME]: {
    value: FormFieldType.DATETIME,
    labelKey: 'forms.builder.fieldTypes.datetime',
    icon: 'CalendarClock',
    category: 'datetime',
    hasPlaceholder: true,
    hasOptions: false,
    hasValidation: true,
    isLayoutElement: false,
  },
  [FormFieldType.HEADING]: {
    value: FormFieldType.HEADING,
    labelKey: 'forms.builder.fieldTypes.heading',
    icon: 'Heading',
    category: 'layout',
    hasPlaceholder: false,
    hasOptions: false,
    hasValidation: false,
    isLayoutElement: true,
  },
  [FormFieldType.PARAGRAPH]: {
    value: FormFieldType.PARAGRAPH,
    labelKey: 'forms.builder.fieldTypes.paragraph',
    icon: 'Text',
    category: 'layout',
    hasPlaceholder: false,
    hasOptions: false,
    hasValidation: false,
    isLayoutElement: true,
  },
  [FormFieldType.DIVIDER]: {
    value: FormFieldType.DIVIDER,
    labelKey: 'forms.builder.fieldTypes.divider',
    icon: 'Minus',
    category: 'layout',
    hasPlaceholder: false,
    hasOptions: false,
    hasValidation: false,
    isLayoutElement: true,
  },
};
