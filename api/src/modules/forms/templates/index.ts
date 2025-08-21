import { FieldDto, FieldType } from '../dto/field.dto';

export enum FormTemplate {
  DATE_TIME_PICKER = 'DateTimePicker',
  PERSONAL_INFORMATION = 'PersonalInformation',
  ATTENDEE_MANAGEMENT = 'AttendeeManagement',
}

export interface FormTemplateDefinition {
  templateName: string;
  description: string;
  requiredFields: string[];
  generateFields: (config?: Record<string, any>) => FieldDto[];
}

export const TEMPLATES: FormTemplateDefinition[] = [
  {
    templateName: FormTemplate.DATE_TIME_PICKER,
    description: 'Date and time selection with calendar integration',
    requiredFields: ['appointment_date', 'appointment_time'],
    generateFields: () => [
      {
        fieldId: 'appointment_date',
        label: 'Appointment Date',
        type: FieldType.DATE,
        required: true,
      },
      {
        fieldId: 'appointment_time',
        label: 'Appointment Time',
        type: FieldType.TIME,
        required: true,
      },
    ],
  },
  {
    templateName: FormTemplate.PERSONAL_INFORMATION,
    description: 'Personal information collection for appointment booking',
    requiredFields: ['firstName', 'lastName', 'email'],
    generateFields: () => [
      {
        fieldId: 'firstName',
        label: 'First Name',
        type: FieldType.TEXT,
        required: true,
      },
      {
        fieldId: 'lastName',
        label: 'Last Name',
        type: FieldType.TEXT,
        required: true,
      },
      {
        fieldId: 'email',
        label: 'Email Address',
        type: FieldType.EMAIL,
        required: true,
      },
    ],
  },
  {
    templateName: FormTemplate.ATTENDEE_MANAGEMENT,
    description: 'Manage additional attendees for appointments',
    requiredFields: [],
    generateFields: () => [],
  },
];

export function getTemplateMap(): Map<string, FormTemplateDefinition> {
  const templateMap = new Map<string, FormTemplateDefinition>();
  for (const template of TEMPLATES) {
    templateMap.set(template.templateName, template);
  }
  return templateMap;
}
