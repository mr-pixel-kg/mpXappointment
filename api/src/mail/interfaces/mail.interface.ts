import * as handlebars from 'handlebars';
import {
  MailOptions,
  MailDeliveryResult,
  MailAttachment,
} from '../types/mail.types';
import { TemplateKey, TemplateContextMap } from '../types/template.types';
import { TemplateMailOptions } from '../templates/template.factory';

export interface IMailService {
  sendMail(options: MailOptions): Promise<MailDeliveryResult>;
  sendTemplatedEmail<T extends TemplateKey>(
    options: TemplateMailOptions<T>,
  ): Promise<MailDeliveryResult>;
  previewMail(options: MailOptions): Promise<string>;
  previewTemplatedEmail<T extends TemplateKey>(
    templateKey: T,
    context: TemplateContextMap[T],
  ): Promise<string>;
  checkConnection(): Promise<boolean>;
}

export interface IMailTemplate {
  render(
    templateName: string,
    context: any,
    isPreviewMode?: boolean,
  ): Promise<{
    html: string;
    text: string;
    subject: string;
    attachments: MailAttachment[];
  }>;
  registerPartial(name: string, template: string): void;
  registerHelper(name: string, helper: handlebars.HelperDelegate): void;
}
