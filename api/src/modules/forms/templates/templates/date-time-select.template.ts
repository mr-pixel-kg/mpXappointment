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
    durationLabel: 'Duration',
    timeSlotsLabel: 'Available Time Slots',
    minDate: 0,
    maxDate: 30,
    durations: [
      {
        label: '20min',
        value: '20',
      },
      {
        label: '40min',
        value: '40',
      },
    ],
    dateConditions: undefined,
    durationConditions: undefined,
  },
  generateFields: (config: any): FormFieldDto[] => {
    return [
      {
        name: 'date',
        label: config.dateLabel || 'Date',
        type: FieldType.DATE,
        required: true,
        conditions: config.dateConditions,
      },
      {
        name: 'duration',
        label: config.durationLabel || 'Time',
        type: FieldType.SELECT,
        required: true,
        options: config.durations,
        conditions: config.durationConditions,
      },
    ];
  },
};
