export const TemplateFieldId = {
  DATE: 'date',
  TIME: 'time',
  START_TIME: 'start_time',
  END_TIME: 'end_time',
  DURATION: 'duration',
  FIRST_NAME: 'first_name',
  LAST_NAME: 'last_name',
  EMAIL: 'email',
  PHONE: 'phone',
  SALUTATION: 'salutation',
  COMPANY: 'company',
  JOB_TITLE: 'job_title',
  WEBSITE: 'website',
  STREET: 'street',
  POSTAL_CODE: 'postal_code',
  CITY: 'city',
  COUNTRY: 'country',
  NOTES: 'notes',
} as const;

export type TemplateFieldId = (typeof TemplateFieldId)[keyof typeof TemplateFieldId];
