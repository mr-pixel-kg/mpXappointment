import { MailMessage, MailResult } from '../types/mail.types';

export interface IMailProvider {
  send(message: MailMessage): Promise<MailResult>;
  verify(): Promise<boolean>;
  getName(): string;
}

export type MailProviderType = 'mailgun' | 'smtp';

export interface MailProviderConfig {
  type: MailProviderType;
  [key: string]: any;
}
