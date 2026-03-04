export * from './appointment.types';
export * from './public-booking.types';
export * from './form.types';
export * from './field-ids';

export interface UserFacingError {
  message: string;
  retryable: boolean;
}

export interface TemplateComponentProps {
  step: import('./form.types').FormStep;
  schema: import('./form.types').FormSchema;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
  calendarFormId?: string;
}
