import type { EmailAttachment } from '../interfaces/mail.interface';

export interface SendMailOptions {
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

export interface MailProvider {
  sendEmail(options: SendMailOptions): Promise<void>;
  verify?(): Promise<boolean>;
}
