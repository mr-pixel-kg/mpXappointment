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
