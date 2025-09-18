import { StepTemplate } from '../template.interface';
import { StepTemplateType } from '../../enums/step-template-type.enum';
import { FieldType } from '../../enums/field-type.enum';
import { FormFieldDto } from '../../dto/form-field.dto';

export const dateTimeSelectTemplate: StepTemplate = {
  id: StepTemplateType.DATE_TIME_SELECT,
  name: 'Date & Time Selection',
  description: 'Date picker with time slot selection',
  defaultConfig: {
    title: 'Select Date & Time',
    description: 'Choose your preferred date and time',
    dateLabel: 'Date',
    durationLabel: 'Time',
    minDate: 0,
    maxDate: 30,
    timeSlots: [
      { label: '30min', value: 30 },
      { label: '60min', value: 60 },
      { label: '120min', value: 120 },
    ],
  },
  generateFields: (config: any): FormFieldDto[] => {
    return [
      {
        name: 'date',
        label: config.dateLabel || 'Date',
        type: FieldType.DATE,
        required: true,
      },
      {
        name: 'duration',
        label: config.durationLabel || 'Time',
        type: FieldType.SELECT,
        required: true,
        options: config.timeSlots,
      },
    ];
  },
};
