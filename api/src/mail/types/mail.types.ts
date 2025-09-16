export interface MailAddress {
  name?: string;
  email: string;
}

export interface MailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
  cid?: string;
}

export interface MailMessage {
  to: MailAddress | MailAddress[];
  from?: MailAddress;
  cc?: MailAddress | MailAddress[];
  bcc?: MailAddress | MailAddress[];
  replyTo?: MailAddress;
  subject: string;
  html?: string;
  text?: string;
  attachments?: MailAttachment[];
  headers?: Record<string, string>;
}

export interface MailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  provider: string;
  timestamp: Date;
}

export interface MailContext {
  [key: string]: any;
}

export interface MailOptions extends MailMessage {
  template?: string;
  context?: MailContext;
}

export interface MailTemplateData {
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  organization?: {
    id: string;
    name: string;
    logo?: string;
  };
  appointment?: {
    id: string;
    title: string;
    start: Date;
    end: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  calendar?: {
    id: string;
    name: string;
    description?: string;
  };
  metadata?: {
    timestamp: Date;
    appName: string;
    appUrl: string;
    supportEmail: string;
  };
}

export enum MailPriority {
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
}

export enum MailTemplateName {
  WELCOME = 'auth/welcome',
  EMAIL_VERIFICATION = 'auth/email-verification',
  PASSWORD_RESET = 'auth/password-reset',
  LOGIN_NOTIFICATION = 'auth/login-notification',

  APPOINTMENT_CONFIRMATION = 'appointments/confirmation',
  APPOINTMENT_REMINDER = 'appointments/reminder',
  APPOINTMENT_CANCELLATION = 'appointments/cancellation',
  APPOINTMENT_RESCHEDULED = 'appointments/rescheduled',
  APPOINTMENT_UPDATED = 'appointments/updated',

  CALENDAR_SHARED = 'notifications/calendar-shared',
  MEMBER_INVITED = 'notifications/member-invited',
  SYSTEM_NOTIFICATION = 'notifications/system-notification',
}
