import type { PaginationQueryDto, SortOrder } from './api.types';
import type { TagResponseDto } from './tag.types';
import type { User } from './user.types';

export const FormRole = {
  OWNER: 'owner',
  EDITOR: 'editor',
  VIEWER: 'viewer',
} as const;

export type FormRole = (typeof FormRole)[keyof typeof FormRole];

export const FormVisibility = {
  PRIVATE: 'private',
  ORGANIZATION: 'organization',
} as const;

export type FormVisibility = (typeof FormVisibility)[keyof typeof FormVisibility];

export interface FormMemberPreview {
  id: string;
  role: FormRole;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: { url: string } | null;
  };
}

export interface FormResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  visibility: FormVisibility;
  isActive: boolean;
  browserTitle: string | null;
  faviconUrl: string | null;
  stepper: boolean;
  organizationId: string;
  role: FormRole | null;
  accessRole?: FormRole | null;
  tags?: TagResponseDto[];
  members?: FormMemberPreview[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateFormDto {
  name: string;
  slug?: string;
  description?: string;
  color?: string;
  visibility?: FormVisibility;
  isActive?: boolean;
  browserTitle?: string;
  stepper?: boolean;
  tagIds?: string[];
}

export interface UpdateFormDto {
  name?: string;
  slug?: string;
  description?: string;
  color?: string;
  visibility?: FormVisibility;
  isActive?: boolean;
  browserTitle?: string;
  stepper?: boolean;
  tagIds?: string[];
}

export const FormSortField = {
  NAME: 'name',
  CREATED_AT: 'created_at',
  UPDATED_AT: 'updated_at',
} as const;

export type FormSortField = (typeof FormSortField)[keyof typeof FormSortField];

export interface FormQueryDto extends PaginationQueryDto {
  sort?: FormSortField;
  order?: SortOrder;
  visibility?: FormVisibility;
  isActive?: boolean;
  role?: FormRole;
  tagIds?: string[];
}

export const AdminFormSortField = {
  NAME: 'name',
  CREATED_AT: 'createdAt',
} as const;

export type AdminFormSortField = (typeof AdminFormSortField)[keyof typeof AdminFormSortField];

export interface AdminFormQueryDto extends PaginationQueryDto {
  organizationId?: string;
  visibility?: FormVisibility;
  isActive?: boolean;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: AdminFormSortField;
  sortOrder?: SortOrder;
}

export interface AdminFormResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  visibility: FormVisibility;
  isActive: boolean;
  browserTitle: string | null;
  faviconUrl: string | null;
  stepper: boolean;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormMemberResponseDto {
  id: string;
  formId: string;
  user: User;
  role: FormRole;
  createdAt: string;
  updatedAt: string;
}

export interface AddFormMemberDto {
  userId: string;
  role?: FormRole;
}

export interface UpdateFormMemberDto {
  role: FormRole;
}

export const FormMemberSortField = {
  ROLE: 'role',
  NAME: 'name',
  CREATED_AT: 'created_at',
} as const;

export type FormMemberSortField = (typeof FormMemberSortField)[keyof typeof FormMemberSortField];

export interface FormMemberQueryDto extends PaginationQueryDto {
  sort?: FormMemberSortField;
  order?: SortOrder;
}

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

export interface TemplateFieldEditPermissions {
  label?: boolean;
  description?: boolean;
  placeholder?: boolean;
  required?: boolean;
  options?: boolean;
  validation?: boolean;
  defaultValue?: boolean;
}

export interface TemplateFieldDefinition {
  field: FormField;
  editPermissions: TemplateFieldEditPermissions;
  isOptional?: boolean;
  defaultEnabled?: boolean;
  isInternal?: boolean;
  group?: TemplateFieldGroup;
}

export const TemplateFieldGroup = {
  BASIC: 'basic',
  BUSINESS: 'business',
  ADDRESS: 'address',
  OTHER: 'other',
} as const;

export type TemplateFieldGroup = (typeof TemplateFieldGroup)[keyof typeof TemplateFieldGroup];

export interface TemplateStepDefinition {
  type: TemplateStepType;
  labelKey: string;
  descriptionKey: string;
  icon: string;
  fields: TemplateFieldDefinition[];
  defaultConfig: TemplateStepConfigData;
}

export type TemplateStepConfigData = Record<string, unknown>;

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

export interface TemplateStepConfig {
  type: TemplateStepType;
  labelKey: string;
  descriptionKey: string;
  icon: string;
  collectedFields: string[];
}

export const TEMPLATE_STEP_CONFIG: Record<TemplateStepType, TemplateStepConfig> = {
  [TemplateStepType.DATE_TIME_SELECT]: {
    type: TemplateStepType.DATE_TIME_SELECT,
    labelKey: 'forms.builder.templates.dateTimeSelect.label',
    descriptionKey: 'forms.builder.templates.dateTimeSelect.description',
    icon: 'CalendarCheck',
    collectedFields: ['start_time', 'end_time', 'duration'],
  },
  [TemplateStepType.DATE_RANGE_SELECT]: {
    type: TemplateStepType.DATE_RANGE_SELECT,
    labelKey: 'forms.builder.templates.dateRangeSelect.label',
    descriptionKey: 'forms.builder.templates.dateRangeSelect.description',
    icon: 'CalendarRange',
    collectedFields: ['start_time', 'end_time'],
  },
  [TemplateStepType.CONTACT_INFO]: {
    type: TemplateStepType.CONTACT_INFO,
    labelKey: 'forms.builder.templates.contactInfo.label',
    descriptionKey: 'forms.builder.templates.contactInfo.description',
    icon: 'UserCircle',
    collectedFields: ['first_name', 'last_name', 'email', 'phone'],
  },
  [TemplateStepType.SUMMARY]: {
    type: TemplateStepType.SUMMARY,
    labelKey: 'forms.builder.templates.summary.label',
    descriptionKey: 'forms.builder.templates.summary.description',
    icon: 'ClipboardCheck',
    collectedFields: [],
  },
};

export interface ConditionOperatorConfig {
  value: ConditionOperator;
  labelKey: string;
  requiresValue: boolean;
  supportedFieldTypes: FormFieldType[] | 'all';
}

export const CONDITION_OPERATOR_CONFIG: Record<ConditionOperator, ConditionOperatorConfig> = {
  [ConditionOperator.EQUALS]: {
    value: ConditionOperator.EQUALS,
    labelKey: 'forms.builder.conditions.operators.equals',
    requiresValue: true,
    supportedFieldTypes: 'all',
  },
  [ConditionOperator.NOT_EQUALS]: {
    value: ConditionOperator.NOT_EQUALS,
    labelKey: 'forms.builder.conditions.operators.notEquals',
    requiresValue: true,
    supportedFieldTypes: 'all',
  },
  [ConditionOperator.GREATER_THAN]: {
    value: ConditionOperator.GREATER_THAN,
    labelKey: 'forms.builder.conditions.operators.greaterThan',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.NUMBER, FormFieldType.RATING],
  },
  [ConditionOperator.LESS_THAN]: {
    value: ConditionOperator.LESS_THAN,
    labelKey: 'forms.builder.conditions.operators.lessThan',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.NUMBER, FormFieldType.RATING],
  },
  [ConditionOperator.GREATER_OR_EQUAL]: {
    value: ConditionOperator.GREATER_OR_EQUAL,
    labelKey: 'forms.builder.conditions.operators.greaterOrEqual',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.NUMBER, FormFieldType.RATING],
  },
  [ConditionOperator.LESS_OR_EQUAL]: {
    value: ConditionOperator.LESS_OR_EQUAL,
    labelKey: 'forms.builder.conditions.operators.lessOrEqual',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.NUMBER, FormFieldType.RATING],
  },
  [ConditionOperator.EMPTY]: {
    value: ConditionOperator.EMPTY,
    labelKey: 'forms.builder.conditions.operators.empty',
    requiresValue: false,
    supportedFieldTypes: 'all',
  },
  [ConditionOperator.NOT_EMPTY]: {
    value: ConditionOperator.NOT_EMPTY,
    labelKey: 'forms.builder.conditions.operators.notEmpty',
    requiresValue: false,
    supportedFieldTypes: 'all',
  },
  [ConditionOperator.CONTAINS]: {
    value: ConditionOperator.CONTAINS,
    labelKey: 'forms.builder.conditions.operators.contains',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.CHECKBOX, FormFieldType.MULTISELECT],
  },
  [ConditionOperator.NOT_CONTAINS]: {
    value: ConditionOperator.NOT_CONTAINS,
    labelKey: 'forms.builder.conditions.operators.notContains',
    requiresValue: true,
    supportedFieldTypes: [FormFieldType.CHECKBOX, FormFieldType.MULTISELECT],
  },
};

export function getFieldTypesByCategory(category: FieldTypeConfig['category']): FormFieldType[] {
  return Object.values(FIELD_TYPE_CONFIG)
    .filter((config) => config.category === category)
    .map((config) => config.value);
}

export const FIELD_TYPE_OPTIONS: { value: FormFieldType; labelKey: string }[] = Object.values(
  FIELD_TYPE_CONFIG,
)
  .filter((config) => !config.isLayoutElement)
  .map((config) => ({
    value: config.value,
    labelKey: config.labelKey,
  }));
