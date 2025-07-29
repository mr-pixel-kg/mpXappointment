import {
  CalendarFormField,
  CommonFormStepName,
  FormFieldType,
} from "@/services/calendar.service.ts";

export const personalInformationFields: CalendarFormField[] = [
  {
    name: "firstName",
    label: "First Name",
    type: FormFieldType.TEXT,
    settings: {},
    validation: { required: true },
  },
  {
    name: "lastName",
    label: "Last Name",
    type: FormFieldType.TEXT,
    validation: {},
    settings: {},
  },
  {
    name: "email",
    label: "Email Address",
    type: FormFieldType.EMAIL,
    settings: {},
    validation: { required: true },
  },
  {
    name: "phone",
    label: "Phone Number",
    type: FormFieldType.TEXT,
    settings: {},
    validation: {},
  },
];

export const dateTimePickerFields: CalendarFormField[] = [
  {
    name: "date",
    label: "Date",
    type: FormFieldType.TEXT,
    settings: {},
    validation: { required: true },
  },
  {
    name: "startTime",
    label: "Start Time",
    type: FormFieldType.TEXT,
    settings: {},
    validation: { required: true },
  },
  {
    name: "endTime",
    label: "End Time",
    type: FormFieldType.TEXT,
    settings: {},
    validation: { required: true },
  },
  {
    name: "duration",
    label: "Duration (minutes)",
    type: FormFieldType.SELECT,
    validation: { required: true },
    settings: {
      options: [
        {
          label: "10 Minuten",
          value: 10,
        },
        {
          label: "30 Minuten",
          value: 30,
        },
        {
          label: "60 Minuten",
          value: 60,
        },
      ],
    },
  },
];

export const getDefaultFieldsForCommonStep = (
  stepName: CommonFormStepName,
): CalendarFormField[] => {
  switch (stepName) {
    case CommonFormStepName.PersonalInformation:
      return personalInformationFields;
    case CommonFormStepName.DateTimePicker:
      return dateTimePickerFields;
    default:
      return [];
  }
};
