import {
  CalendarFormField,
  CommonFormStepName,
  FormFieldType,
} from "@/services/calendar.service";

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
    settings: {},
    validation: { required: true },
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
    name: "duration",
    label: "Duration",
    type: FormFieldType.SELECT,
    settings: {
      options: [
        { label: "30 minutes", value: 30 },
        { label: "1 hour", value: 60 },
        { label: "1.5 hours", value: 90 },
        { label: "2 hours", value: 120 },
      ],
    },
    validation: { required: true },
  },
  {
    name: "date",
    label: "Date",
    type: FormFieldType.DATE,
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
];

export const attendeeManagementFields: CalendarFormField[] = [
  {
    name: "attendeeCount",
    label: "Number of Attendees",
    type: FormFieldType.NUMBER,
    settings: {},
    validation: { required: true, min: 1, max: 10 },
  },
];

export const getDefaultFieldsForCommonStep = (
  stepName: CommonFormStepName,
): CalendarFormField[] => {
  switch (stepName) {
    case CommonFormStepName.PersonalInformation:
      return [...personalInformationFields];
    case CommonFormStepName.DateTimePicker:
      return [...dateTimePickerFields];
    case CommonFormStepName.AttendeeManagement:
      return [...attendeeManagementFields];
    default:
      return [];
  }
};
