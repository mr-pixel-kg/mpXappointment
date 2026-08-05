export const MailTemplateType = {
  APPOINTMENT_CREATED: 'appointment_created',
  APPOINTMENT_CONFIRMED: 'appointment_confirmed',
  APPOINTMENT_CANCELLED: 'appointment_cancelled',
  APPOINTMENT_OWNER_NOTIFICATION: 'appointment_owner_notification',
} as const;

export type MailTemplateType = (typeof MailTemplateType)[keyof typeof MailTemplateType];

export type TemplateVariableType = 'string' | 'number' | 'boolean' | 'object' | 'array';

export interface TemplateVariable {
  name: string;
  path: string;
  type: TemplateVariableType;
  children?: TemplateVariable[];
}

export const MailTemplateResolvedFrom = {
  LANGUAGE: 'language',
  SHARED: 'shared',
  DEFAULT: 'default',
} as const;

export type MailTemplateResolvedFrom =
  (typeof MailTemplateResolvedFrom)[keyof typeof MailTemplateResolvedFrom];

export const SHARED_LANGUAGE_SEGMENT = 'shared';

export interface MailTemplateResponse {
  id: string;
  templateType: MailTemplateType;
  language: string | null;
  resolvedFrom: MailTemplateResolvedFrom;
  subjectTemplate: string | null;
  body: string;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UpsertMailTemplatePayload {
  body: string;
  subjectTemplate?: string;
  isActive?: boolean;
}

export interface ValidateTemplatePayload {
  templateType: MailTemplateType;
  body: string;
  subjectTemplate?: string;
}

export interface PreviewTemplatePayload {
  templateType: MailTemplateType;
  language: string;
  body: string;
  subjectTemplate?: string;
}

export interface TemplateValidationError {
  message: string;
  line?: number;
  column?: number;
}

export interface ValidationResult {
  valid: boolean;
  errors?: TemplateValidationError[];
}

export interface PreviewResult {
  html: string;
  subject: string | null;
}

export interface VariablesResult {
  templateType: MailTemplateType;
  translations: TemplateVariable[];
  data: TemplateVariable[];
}

export const MAIL_TEMPLATE_LABELS: Record<MailTemplateType, string> = {
  [MailTemplateType.APPOINTMENT_CREATED]: 'mailTemplates.types.appointmentCreated',
  [MailTemplateType.APPOINTMENT_CONFIRMED]: 'mailTemplates.types.appointmentConfirmed',
  [MailTemplateType.APPOINTMENT_CANCELLED]: 'mailTemplates.types.appointmentCancelled',
  [MailTemplateType.APPOINTMENT_OWNER_NOTIFICATION]: 'mailTemplates.types.ownerNotification',
};

export const MAIL_TEMPLATE_LANGUAGES = ['de', 'en'] as const;

export type MailTemplateLanguage = (typeof MAIL_TEMPLATE_LANGUAGES)[number];
