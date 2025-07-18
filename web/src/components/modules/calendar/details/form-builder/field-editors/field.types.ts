export enum FormFieldType {
  TEXT = "text",
  EMAIL = "email",
  NUMBER = "number",
  DATE = "date",
  SELECT = "select",
  RADIO = "radio",
  CHECKBOX = "checkbox",
  TEXTAREA = "textarea",
  PASSWORD = "password",
}

interface Option {
  label: string;
  value: string | number;
}

interface BaseField {
  name: string;
  label: string;
  description?: string;
}

export interface TextField extends BaseField {
  type: FormFieldType.TEXT;
  settings: {
    placeholder: string;
  };
  validation: {
    required: boolean;
    pattern?: string;
    minLength?: number;
    maxLength?: number;
  };
}

export interface EmailField extends BaseField {
  type: FormFieldType.EMAIL;
  settings: {
    placeholder: string;
  };
  validation: {
    required: boolean;
    pattern: string;
  };
}

export interface NumberField extends BaseField {
  type: FormFieldType.NUMBER;
  settings: {
    placeholder: string;
    step: number;
  };
  validation: {
    required: boolean;
    minLength: number;
    maxLength: number;
  };
}

export interface PasswordField extends BaseField {
  type: FormFieldType.PASSWORD;
  settings: {
    placeholder: string;
  };
  validation: {
    required: boolean;
    pattern: string;
    minLength: number;
    maxLength: number;
  };
}

export interface TextareaField extends BaseField {
  type: FormFieldType.TEXTAREA;
  settings: {
    placeholder: string;
    rows: number;
  };
  validation: {
    required: boolean;
    pattern: string;
    minLength: number;
    maxLength: number;
  };
}

export interface SelectField extends BaseField {
  type: FormFieldType.SELECT;
  settings: {
    placeholder: string;
    options: Option[];
  };
  validation: {
    required: boolean;
  };
}

export interface RadioField extends BaseField {
  type: FormFieldType.RADIO;
  settings: {
    options: Option[];
  };
  validation: {
    required: boolean;
  };
}

export interface CheckboxField extends BaseField {
  type: FormFieldType.CHECKBOX;
  settings: {
    defaultChecked: boolean;
  };
  validation: {
    required: boolean;
  };
}

export interface DateField extends BaseField {
  type: FormFieldType.DATE;
  settings: {
    placeholder: string;
  };
  validation: {
    required: boolean;
    minDate: string;
    maxDate: string;
  };
}

export type CalendarFormField =
  | TextField
  | EmailField
  | NumberField
  | PasswordField
  | TextareaField
  | SelectField
  | RadioField
  | CheckboxField
  | DateField;
