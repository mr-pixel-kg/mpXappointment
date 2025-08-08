export interface BaseContext {
  user?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    fullName?: string;
  };
  appName?: string;
  appUrl?: string;
  supportEmail?: string;
  year?: number;
  timestamp?: Date;
}

export type SignUpContext = BaseContext;

export interface EmailVerificationContext extends BaseContext {
  verificationUrl?: string;
  expiresAt?: Date;
}

export interface PasswordResetContext extends BaseContext {
  resetUrl?: string;
  expiresAt?: Date;
}

export interface LoginNotificationContext extends BaseContext {
  loginInfo?: {
    ip?: string;
    userAgent?: string;
    timestamp?: Date;
    location?: string;
    device?: string;
    browser?: string;
    os?: string;
    platform?: string;
    language?: string;
    timezone?: string;
    screenResolution?: string;
    fingerprint?: string;
  };
}

export interface AppointmentConfirmationContext extends BaseContext {
  appointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  calendar?: {
    id?: string;
    name?: string;
    description?: string;
  };
}

export interface AppointmentReminderContext extends BaseContext {
  appointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  calendar?: {
    id?: string;
    name?: string;
    description?: string;
  };
  reminderTime?: string;
}

export interface AppointmentCancellationContext extends BaseContext {
  appointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  calendar?: {
    id?: string;
    name?: string;
    description?: string;
  };
  cancellationReason?: string;
  cancelledBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export interface AppointmentRescheduledContext extends BaseContext {
  originalAppointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  newAppointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
    attendees?: string[];
  };
  calendar?: {
    id?: string;
    name?: string;
    description?: string;
  };
  rescheduledBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export interface AppointmentPendingConfirmationContext extends BaseContext {
  appointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
  };
  calendar?: {
    id?: string;
    name?: string;
  };
  confirmationToken?: string;
  confirmationExpiresAt?: Date;
}

export interface AppointmentDeclinedContext extends BaseContext {
  appointment?: {
    id?: string;
    title?: string;
    start?: Date;
    end?: Date;
    location?: string;
    description?: string;
  };
  calendar?: {
    id?: string;
    name?: string;
  };
  declineReason?: string;
}

export interface CalendarSharedContext extends BaseContext {
  calendar?: {
    id?: string;
    name?: string;
    description?: string;
  };
  sharedBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  permissions?: string[];
  accessUrl?: string;
}

export interface MemberInvitedContext extends BaseContext {
  invitee?: {
    email?: string;
    name?: string;
  };
  inviter?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  organization?: {
    id?: string;
    name?: string;
  };
  role?: string;
  inviteUrl?: string;
  expiresAt?: Date;
}

export interface SystemNotificationContext extends BaseContext {
  notification?: {
    title?: string;
    message?: string;
    type?: 'info' | 'warning' | 'error' | 'success';
    actionUrl?: string;
    actionText?: string;
  };
}

export interface TemplateContextMap {
  'auth/sign-up': SignUpContext;
  'auth/email-verification': EmailVerificationContext;
  'auth/password-reset': PasswordResetContext;
  'auth/login-notification': LoginNotificationContext;
  'appointments/confirmation': AppointmentConfirmationContext;
  'appointments/reminder': AppointmentReminderContext;
  'appointments/cancellation': AppointmentCancellationContext;
  'appointments/rescheduled': AppointmentRescheduledContext;
  'appointments/pending-confirmation': AppointmentPendingConfirmationContext;
  'appointments/declined': AppointmentDeclinedContext;
  'notifications/calendar-shared': CalendarSharedContext;
  'notifications/member-invited': MemberInvitedContext;
  'notifications/system-notification': SystemNotificationContext;
}

export type TemplateKey = keyof TemplateContextMap;
export type TemplateContext<T extends TemplateKey> = TemplateContextMap[T];
