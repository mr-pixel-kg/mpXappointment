import { StepTemplate } from '../template.interface';
import { StepTemplateType } from '../../enums/step-template-type.enum';
import { FieldType } from '../../enums/field-type.enum';
import { FormFieldDto } from '../../dto/form-field.dto';

export const contactInfoTemplate: StepTemplate = {
  id: StepTemplateType.CONTACT_INFO,
  name: 'Contact Information',
  description: 'Contact information collection',
  defaultConfig: {
    title: 'Contact Information',
    description: 'How can we reach you?',
    firstNameLabel: 'First Name',
    lastNameLabel: 'Last Name',
    emailLabel: 'Email',
    phoneNumberLabel: 'Phone Number',
    emailAddressLabel: 'Email Address',
    contactPreferenceLabel: 'Contact Preference',
    includePhone: true,
    includeNote: false,
    requirePhone: true,
    requireNote: false,
    phoneConditions: undefined,
    noteConditions: undefined,
  },
  generateFields: (config: any): FormFieldDto[] => {
    const fields: FormFieldDto[] = [];

    if (config.includeEmail) {
      fields.push({
        name: 'email',
        label: 'Email Address',
        type: FieldType.EMAIL,
        required: true,
      });
    }

    if (config.includePhone) {
      fields.push({
        name: 'phone',
        label: 'Phone Number',
        type: FieldType.TEXT,
        required: config.requirePhone ?? true,
        conditions: config.phoneConditions,
      });
    }

    if (config.includePreferences) {
      fields.push({
        name: 'note',
        label: 'Additional message',
        type: FieldType.TEXTAREA,
        required: config.requireNote ?? false,
        conditions: config.noteConditions,
      });
    }

    return fields;
  },
};
