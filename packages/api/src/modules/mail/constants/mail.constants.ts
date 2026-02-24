export const MAIL_PROVIDER_TOKEN = 'MAIL_PROVIDER';
export const MAIL_QUEUE_CONFIG = Symbol('MAIL_QUEUE_CONFIG');

export interface MailQueueConfig {
  concurrency: number;
  rateLimitMax: number;
  rateLimitDuration: number;
}

export enum MailProviderType {
  SMTP = 'smtp',
  RESEND = 'resend',
}
