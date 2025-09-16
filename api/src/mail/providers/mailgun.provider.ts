import { Injectable, Logger } from '@nestjs/common';
import Mailgun from 'mailgun.js';
import FormData from 'form-data';
import { IMailProvider } from './mail-provider.interface';
import { MailMessage, MailResult, MailAddress } from '../types/mail.types';

export interface MailgunConfig {
  apiKey: string;
  domain: string;
  host?: string;
  defaults?: {
    from: MailAddress;
  };
}

@Injectable()
export class MailgunProvider implements IMailProvider {
  private readonly logger = new Logger(MailgunProvider.name);
  private readonly mailgun: ReturnType<typeof Mailgun.prototype.client>;
  private readonly domain: string;
  private readonly defaultFrom: MailAddress | undefined;

  constructor(private readonly config: MailgunConfig) {
    if (!config.apiKey || !config.domain) {
      throw new Error('Mailgun API key and domain are required');
    }

    const mg = new Mailgun(FormData);
    this.mailgun = mg.client({
      username: 'api',
      key: config.apiKey,
      url: `https://${config.host || 'api.mailgun.net'}`,
    });

    this.domain = config.domain;
    this.defaultFrom = config.defaults?.from;

    this.logger.log(`Mailgun provider initialized for domain: ${this.domain}`);
  }

  getName(): string {
    return 'mailgun';
  }

  async send(message: MailMessage): Promise<MailResult> {
    try {
      const mailgunOptions = this.transformToMailgunFormat(message);

      const response = await this.mailgun.messages.create(
        this.domain,
        mailgunOptions,
      );

      this.logger.log(`Email sent via Mailgun. ID: ${response.id}`);

      return {
        success: true,
        messageId: response.id,
        provider: this.getName(),
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error('Failed to send email via Mailgun:', error);

      return {
        success: false,
        error: error.message,
        provider: this.getName(),
        timestamp: new Date(),
      };
    }
  }

  async verify(): Promise<boolean> {
    try {
      await this.mailgun.domains.get(this.domain);
      this.logger.log('Mailgun connection verified successfully');
      return true;
    } catch (error) {
      this.logger.error('Mailgun connection verification failed:', error);
      return false;
    }
  }

  private transformToMailgunFormat(message: MailMessage): any {
    const mailgunMessage: any = {
      from: message.from
        ? this.formatAddress(message.from)
        : this.defaultFrom
          ? this.formatAddress(this.defaultFrom)
          : undefined,
      to: this.formatAddresses(message.to),
      subject: message.subject,
      html: message.html,
      text: message.text,
    };

    if (!mailgunMessage.from) {
      throw new Error('From address is required');
    }

    if (message.cc) {
      mailgunMessage.cc = this.formatAddresses(message.cc);
    }

    if (message.bcc) {
      mailgunMessage.bcc = this.formatAddresses(message.bcc);
    }

    if (message.replyTo) {
      mailgunMessage['h:Reply-To'] = this.formatAddress(message.replyTo);
    }

    if (message.attachments && message.attachments.length > 0) {
      const regularAttachments = message.attachments.filter((a) => !a.cid);
      const inlineAttachments = message.attachments.filter((a) => a.cid);

      if (regularAttachments.length > 0) {
        mailgunMessage.attachment = regularAttachments.map((attachment) => ({
          filename: attachment.filename,
          data: Buffer.isBuffer(attachment.content)
            ? attachment.content
            : Buffer.from(attachment.content),
          contentType: attachment.contentType,
        }));
      }

      if (inlineAttachments.length > 0) {
        mailgunMessage.inline = inlineAttachments.map((attachment) => ({
          filename: attachment.filename,
          data: Buffer.isBuffer(attachment.content)
            ? attachment.content
            : Buffer.from(attachment.content),
        }));
      }
    }

    if (message.headers) {
      Object.keys(message.headers).forEach((key) => {
        mailgunMessage[`h:${key}`] = message.headers![key];
      });
    }

    return mailgunMessage;
  }

  private formatAddresses(
    addresses: MailAddress | MailAddress[],
  ): string | string[] {
    if (Array.isArray(addresses)) {
      return addresses.map((addr) => this.formatAddress(addr));
    }
    return this.formatAddress(addresses);
  }

  private formatAddress(address: MailAddress): string {
    if (address.name) {
      return `${address.name} <${address.email}>`;
    }
    return address.email;
  }
}
