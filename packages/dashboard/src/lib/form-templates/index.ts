import {
  FormFieldType,
  TemplateFieldGroup,
  TemplateStepType,
  type FieldOption,
  type FormField,
  type TemplateFieldDefinition,
  type TemplateStepConfigData,
  type TemplateStepDefinition,
} from '@/types';

export const DEFAULT_DURATION_OPTIONS: FieldOption[] = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
];

export const DEFAULT_SALUTATION_OPTIONS: FieldOption[] = [
  { value: 'Mr', label: 'Mr' },
  { value: 'Ms', label: 'Ms' },
  { value: 'Mx', label: 'Mx' },
];

const CONTACT_FIELD_PERMISSIONS = {
  label: true,
  description: true,
  placeholder: true,
  required: true,
};

function optionalContactField(
  id: string,
  type: FormFieldType,
  label: string,
  group: TemplateFieldGroup,
  extra: Partial<FormField> = {},
): TemplateFieldDefinition {
  return {
    field: { id, type, label, required: false, ...extra },
    editPermissions: {
      ...CONTACT_FIELD_PERMISSIONS,
      options: extra.options !== undefined,
    },
    isOptional: true,
    defaultEnabled: false,
    group,
  };
}

export const TEMPLATE_DEFINITIONS: Record<TemplateStepType, TemplateStepDefinition> = {
  [TemplateStepType.DATE_TIME_SELECT]: {
    type: TemplateStepType.DATE_TIME_SELECT,
    labelKey: 'forms.builder.templates.dateTimeSelect.label',
    descriptionKey: 'forms.builder.templates.dateTimeSelect.description',
    icon: 'CalendarCheck',
    fields: [
      {
        field: {
          id: 'date',
          type: FormFieldType.DATE,
          label: 'Date',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          required: false,
        },
      },
      {
        field: {
          id: 'time',
          type: FormFieldType.TIME,
          label: 'Time',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          required: false,
        },
      },
      {
        field: {
          id: 'duration',
          type: FormFieldType.SELECT,
          label: 'Duration',
          required: true,
          options: DEFAULT_DURATION_OPTIONS,
          defaultValue: '30',
        },
        editPermissions: {
          label: true,
          description: true,
          required: false,
          options: true,
          defaultValue: true,
        },
      },
      {
        field: {
          id: 'start_time',
          type: FormFieldType.DATETIME,
          label: 'Start Time',
          required: true,
        },
        editPermissions: {},
        isInternal: true,
      },
      {
        field: {
          id: 'end_time',
          type: FormFieldType.DATETIME,
          label: 'End Time',
          required: true,
        },
        editPermissions: {},
        isInternal: true,
      },
    ],
    defaultConfig: {},
  },

  [TemplateStepType.DATE_RANGE_SELECT]: {
    type: TemplateStepType.DATE_RANGE_SELECT,
    labelKey: 'forms.builder.templates.dateRangeSelect.label',
    descriptionKey: 'forms.builder.templates.dateRangeSelect.description',
    icon: 'CalendarRange',
    fields: [
      {
        field: {
          id: 'date',
          type: FormFieldType.DATE,
          label: 'Time period',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          required: false,
        },
      },
      {
        field: {
          id: 'start_time',
          type: FormFieldType.DATETIME,
          label: 'Start Time',
          required: true,
        },
        editPermissions: {},
        isInternal: true,
      },
      {
        field: {
          id: 'end_time',
          type: FormFieldType.DATETIME,
          label: 'End Time',
          required: true,
        },
        editPermissions: {},
        isInternal: true,
      },
    ],
    defaultConfig: {
      spanMode: 'unit',
      unit: 'week',
      lookaheadDays: 90,
      minDays: 1,
      maxDays: 14,
    },
  },

  [TemplateStepType.CONTACT_INFO]: {
    type: TemplateStepType.CONTACT_INFO,
    labelKey: 'forms.builder.templates.contactInfo.label',
    descriptionKey: 'forms.builder.templates.contactInfo.description',
    icon: 'UserCircle',
    fields: [
      optionalContactField(
        'salutation',
        FormFieldType.SELECT,
        'Salutation',
        TemplateFieldGroup.BASIC,
        { options: DEFAULT_SALUTATION_OPTIONS },
      ),
      {
        field: {
          id: 'first_name',
          type: FormFieldType.TEXT,
          label: 'First Name',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          placeholder: true,
          required: false,
        },
        group: TemplateFieldGroup.BASIC,
      },
      {
        field: {
          id: 'last_name',
          type: FormFieldType.TEXT,
          label: 'Last Name',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          placeholder: true,
          required: false,
        },
        group: TemplateFieldGroup.BASIC,
      },
      {
        field: {
          id: 'email',
          type: FormFieldType.EMAIL,
          label: 'Email',
          required: true,
        },
        editPermissions: {
          label: true,
          description: true,
          placeholder: true,
          required: false,
        },
        group: TemplateFieldGroup.BASIC,
      },
      {
        field: {
          id: 'phone',
          type: FormFieldType.PHONE,
          label: 'Phone',
          required: false,
        },
        editPermissions: {
          label: true,
          description: true,
          placeholder: true,
          required: true,
        },
        group: TemplateFieldGroup.BASIC,
        isOptional: true,
      },
      optionalContactField('company', FormFieldType.TEXT, 'Company', TemplateFieldGroup.BUSINESS),
      optionalContactField(
        'job_title',
        FormFieldType.TEXT,
        'Job Title',
        TemplateFieldGroup.BUSINESS,
      ),
      optionalContactField('website', FormFieldType.TEXT, 'Website', TemplateFieldGroup.BUSINESS),
      optionalContactField(
        'street',
        FormFieldType.TEXT,
        'Street Address',
        TemplateFieldGroup.ADDRESS,
      ),
      optionalContactField(
        'postal_code',
        FormFieldType.TEXT,
        'Postal Code',
        TemplateFieldGroup.ADDRESS,
      ),
      optionalContactField('city', FormFieldType.TEXT, 'City', TemplateFieldGroup.ADDRESS),
      optionalContactField('country', FormFieldType.TEXT, 'Country', TemplateFieldGroup.ADDRESS),
      optionalContactField('notes', FormFieldType.TEXTAREA, 'Message', TemplateFieldGroup.OTHER),
    ],
    defaultConfig: {
      phoneEnabled: true,
    },
  },

  [TemplateStepType.SUMMARY]: {
    type: TemplateStepType.SUMMARY,
    labelKey: 'forms.builder.templates.summary.label',
    descriptionKey: 'forms.builder.templates.summary.description',
    icon: 'ClipboardCheck',
    fields: [],
    defaultConfig: {},
  },
};

export function generateTemplateFields(
  templateType: TemplateStepType,
  config?: TemplateStepConfigData,
): FormField[] {
  const definition = TEMPLATE_DEFINITIONS[templateType];
  if (!definition) {
    return [];
  }

  return definition.fields
    .filter((fd) => isFieldDefinitionEnabled(fd, config))
    .map((fd) => {
      const field: FormField = { ...fd.field };

      if (fd.field.options) {
        field.options = fd.field.options.map((opt) => ({ ...opt }));
      }

      const fieldConfig = config?.[fd.field.id] as Record<string, unknown> | undefined;
      if (fieldConfig) {
        if (fd.editPermissions.label && typeof fieldConfig.label === 'string') {
          field.label = fieldConfig.label;
        }
        if (fd.editPermissions.description && typeof fieldConfig.description === 'string') {
          field.description = fieldConfig.description;
        }
        if (fd.editPermissions.placeholder && typeof fieldConfig.placeholder === 'string') {
          field.placeholder = fieldConfig.placeholder;
        }
        if (fd.editPermissions.options && Array.isArray(fieldConfig.options)) {
          field.options = fieldConfig.options as FieldOption[];
        }
        if (fd.editPermissions.defaultValue && fieldConfig.defaultValue !== undefined) {
          field.defaultValue = fieldConfig.defaultValue;
        }
        if (fd.editPermissions.required && typeof fieldConfig.required === 'boolean') {
          field.required = fieldConfig.required;
        }
      }

      return field;
    });
}

function isFieldDefinitionEnabled(
  fd: TemplateFieldDefinition,
  config?: TemplateStepConfigData,
): boolean {
  if (!fd.isOptional) return true;
  const enabled = config?.[`${fd.field.id}Enabled`];
  if (typeof enabled === 'boolean') return enabled;
  return fd.defaultEnabled ?? true;
}

export function isTemplateFieldEnabled(
  templateType: TemplateStepType,
  fieldId: string,
  config?: TemplateStepConfigData,
): boolean {
  const fieldDef = getTemplateFieldDefinition(templateType, fieldId);
  if (!fieldDef) return false;
  return isFieldDefinitionEnabled(fieldDef, config);
}

export function getTemplateDefinition(
  templateType: TemplateStepType,
): TemplateStepDefinition | undefined {
  return TEMPLATE_DEFINITIONS[templateType];
}

export function getTemplateFieldDefinition(
  templateType: TemplateStepType,
  fieldId: string,
): TemplateFieldDefinition | undefined {
  const definition = TEMPLATE_DEFINITIONS[templateType];
  if (!definition) return undefined;
  return definition.fields.find((fd) => fd.field.id === fieldId);
}

export function canEditTemplateFieldProperty(
  templateType: TemplateStepType,
  fieldId: string,
  property: keyof TemplateFieldDefinition['editPermissions'],
): boolean {
  const fieldDef = getTemplateFieldDefinition(templateType, fieldId);
  if (!fieldDef) return false;
  return fieldDef.editPermissions[property] === true;
}
export function isTemplateFieldOptional(templateType: TemplateStepType, fieldId: string): boolean {
  const fieldDef = getTemplateFieldDefinition(templateType, fieldId);
  return fieldDef?.isOptional === true;
}
