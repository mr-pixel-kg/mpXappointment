import { Injectable, Logger } from '@nestjs/common';
import { TemplateKey, TemplateContextMap } from '../types/template.types';
import { MailOptions } from '../types/mail.types';

export interface TemplateMailOptions<T extends TemplateKey> {
  to: { name?: string; email: string } | { name?: string; email: string }[];
  cc?: { name?: string; email: string } | { name?: string; email: string }[];
  bcc?: { name?: string; email: string } | { name?: string; email: string }[];
  from?: { name?: string; email: string };
  replyTo?: { name?: string; email: string };
  template: T;
  context: TemplateContextMap[T];
  headers?: Record<string, string>;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
    cid?: string;
  }>;
}

@Injectable()
export class TemplateFactory {
  private readonly logger = new Logger(TemplateFactory.name);

  create<T extends TemplateKey>(options: TemplateMailOptions<T>): MailOptions {
    const enhancedContext = this.enhanceContext(options.context);

    return {
      to: options.to,
      cc: options.cc,
      bcc: options.bcc,
      from: options.from,
      replyTo: options.replyTo,
      subject: '',
      template: options.template,
      context: enhancedContext,
      headers: options.headers,
      attachments: options.attachments,
    };
  }

  previewTemplate<T extends TemplateKey>(
    templateKey: T,
    context: TemplateContextMap[T],
  ): MailOptions {
    return this.create({
      to: { name: 'Preview User', email: 'preview@example.com' },
      template: templateKey,
      context,
    });
  }

  private enhanceContext<T extends TemplateKey>(
    context: TemplateContextMap[T],
  ): TemplateContextMap[T] {
    const baseContext = context as any;

    baseContext.appName =
      baseContext.appName || process.env.MAIL_FROM_NAME || 'MpxAppointment';
    baseContext.appUrl =
      baseContext.appUrl || process.env.WEB_BASE_URL || 'http://localhost:3000';
    baseContext.supportEmail =
      baseContext.supportEmail ||
      process.env.MAIL_REPLY_TO ||
      'support@mpxappointment.app';
    baseContext.year = baseContext.year || new Date().getFullYear();
    baseContext.timestamp = baseContext.timestamp || new Date();

    if ('user' in context && context.user) {
      const user = context.user as any;
      if (user.firstName && user.lastName && !user.fullName) {
        user.fullName = `${user.firstName} ${user.lastName}`;
      }
    }

    return context;
  }
}
