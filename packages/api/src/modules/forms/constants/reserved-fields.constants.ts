export const ReservedFields = {
  START_TIME: 'start_time',
  END_TIME: 'end_time',

  FIRST_NAME: 'first_name',
  LAST_NAME: 'last_name',
  EMAIL: 'email',
  PHONE: 'phone',

  APPOINTMENT_TYPE: 'appointment_type',
  NOTES: 'notes',
  LOCATION: 'location',

  COMPANY: 'company',
  TITLE: 'title',
} as const;

export type ReservedFieldKey = keyof typeof ReservedFields;
export type ReservedFieldName = (typeof ReservedFields)[ReservedFieldKey];

export const REQUIRED_APPOINTMENT_FIELDS: ReservedFieldName[] = [
  ReservedFields.START_TIME,
  ReservedFields.END_TIME,
];

export const ATTENDEE_FIELDS: ReservedFieldName[] = [
  ReservedFields.FIRST_NAME,
  ReservedFields.LAST_NAME,
  ReservedFields.EMAIL,
  ReservedFields.PHONE,
];

export const FIELD_NAME_TO_KEY: Record<ReservedFieldName, string> = {
  [ReservedFields.START_TIME]: 'startTime',
  [ReservedFields.END_TIME]: 'endTime',
  [ReservedFields.FIRST_NAME]: 'firstName',
  [ReservedFields.LAST_NAME]: 'lastName',
  [ReservedFields.EMAIL]: 'email',
  [ReservedFields.PHONE]: 'phone',
  [ReservedFields.APPOINTMENT_TYPE]: 'appointmentType',
  [ReservedFields.NOTES]: 'notes',
  [ReservedFields.LOCATION]: 'location',
  [ReservedFields.COMPANY]: 'company',
  [ReservedFields.TITLE]: 'title',
};
