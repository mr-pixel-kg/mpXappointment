export interface EmailAttachment {
  filename: string;
  content: string;
  contentType: string;
  encoding: 'base64';
}

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: {
    name?: string;
    email: string;
  };
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface EmailUser {
  email: string;
  firstName?: string;
  lastName?: string;
  language?: string;
}

export interface LoginMetadata {
  timestamp: Date;
  device: string;
  location: string;
  ipAddress: string;
  browser: string;
}

export interface FooterTranslations {
  automated: string;
  copyright: string;
  impressumHeading: string;
  privacyLinkLabel: string;
  ownerLabel: string;
  phoneLabel: string;
  emailLabel: string;
}

export interface WelcomeEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body1: string;
  body2: string;
  signature: string;
  team: string;
  footer: FooterTranslations;
}

export interface VerificationEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  button: string;
  expires: string;
  alternativeText: string;
  ignore: string;
  footer: FooterTranslations;
}

export interface PasswordResetEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  button: string;
  expires: string;
  alternativeText: string;
  ignore: string;
  footer: FooterTranslations;
}

export interface LoginNotificationEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  labels: {
    time: string;
    device: string;
    browser: string;
    location: string;
    ip: string;
  };
  notYou: string;
  footer: FooterTranslations;
}

export interface OrganizationInvitationEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  button: string;
  expires: string;
  alternativeText: string;
  ignore: string;
  codeLabel: string;
  codeInstruction: string;
  footer: FooterTranslations;
}

export interface MailTemplateContext {
  organizationId: string;
  formId?: string;
}

export interface AppointmentEmailData {
  appointmentId: string;
  calendarName: string;
  start: Date;
  end: Date;
  allDay?: { startDate: string; endDate: string };
  timezone: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  onlineMeetingUrl?: string;
}

export interface AttendeeEmailData {
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  company?: string;
  language?: string;
}

export interface AppointmentDetailsLabels {
  dateLabel: string;
  timeLabel: string;
  calendarLabel: string;
  meetingLinkLabel?: string;
  joinMeetingButton?: string;
}

export interface AppointmentCreatedEmailTranslations {
  preview: string;
  previewPending: string;
  heading: string;
  headingPending: string;
  greeting: string;
  body: string;
  bodyConfirmed: string;
  bodyPending: string;
  details: AppointmentDetailsLabels;
  confirmButton: string;
  cancelButton: string;
  confirmNote: string;
  cancelNote: string;
  footer: FooterTranslations;
}

export interface AppointmentConfirmedEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  details: AppointmentDetailsLabels;
  cancelButton: string;
  cancelNote: string;
  footer: FooterTranslations;
}

export interface AppointmentCancelledEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  details: AppointmentDetailsLabels;
  reasonLabel: string;
  rebookText: string;
  footer: FooterTranslations;
}

export interface AttendeeDetailsLabels {
  label: string;
  emailLabel: string;
  phoneLabel: string;
  companyLabel?: string;
}

export interface TwoFactorOtpEmailTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  codeLabel: string;
  expires: string;
  ignore: string;
  footer: FooterTranslations;
}

export interface AppointmentOwnerNotificationTranslations {
  preview: string;
  heading: string;
  greeting: string;
  body: string;
  cancelledByLabel: string;
  cancelledByAttendee: string;
  cancelledByAdmin: string;
  reasonLabel: string;
  attendeeDetails: AttendeeDetailsLabels;
  appointmentDetails: AppointmentDetailsLabels;
  viewButton: string;
  footer: FooterTranslations;
}
