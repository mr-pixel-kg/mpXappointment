import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import Mailgun from 'mailgun.js';
import FormData from 'form-data';
import mailConfig from '@/config/mail.config';
import { MailOptions, MailDeliveryResult } from './types/mail.types';

@Injectable()
export class MailgunService {
  private readonly logger = new Logger(MailgunService.name);
  private readonly mailgun: ReturnType<typeof Mailgun.prototype.client>;

  constructor(
    @Inject(mailConfig.KEY)
    private readonly mailConfiguration: ConfigType<typeof mailConfig>,
  ) {
    if (
      !this.mailConfiguration.mailgun.apiKey ||
      !this.mailConfiguration.mailgun.domain
    ) {
      throw new Error('Mailgun API key and domain are required');
    }

    const mg = new Mailgun(FormData);
    this.mailgun = mg.client({
      username: 'api',
      key: this.mailConfiguration.mailgun.apiKey,
      url: `https://${this.mailConfiguration.mailgun.host}`,
    });

    this.logger.log(
      `Mailgun service initialized for domain: ${this.mailConfiguration.mailgun.domain}`,
    );
  }

  async sendMail(options: MailOptions): Promise<MailDeliveryResult> {
    try {
      this.logger.debug(
        `Sending email via Mailgun to: ${JSON.stringify(options.to)}`,
      );

      const mailgunOptions: any = {
        from: options.from
          ? this.formatSingleRecipient(options.from)
          : `${this.mailConfiguration.defaults.from.name} <${this.mailConfiguration.defaults.from.address}>`,
        to: this.formatRecipients(options.to),
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      if (options.cc) {
        mailgunOptions.cc = this.formatRecipients(options.cc);
      }

      if (options.bcc) {
        mailgunOptions.bcc = this.formatRecipients(options.bcc);
      }

      if (options.replyTo) {
        mailgunOptions['h:Reply-To'] = this.formatSingleRecipient(
          options.replyTo,
        );
      }

      if (options.attachments && options.attachments.length > 0) {
        const regularAttachments = options.attachments.filter((a) => !a.cid);
        const inlineAttachments = options.attachments.filter((a) => a.cid);

        if (regularAttachments.length > 0) {
          mailgunOptions.attachment = regularAttachments.map((attachment) => ({
            filename: attachment.filename || 'attachment',
            data: Buffer.isBuffer(attachment.content)
              ? attachment.content
              : Buffer.from(attachment.content as string),
            contentType: attachment.contentType,
          }));
        }

        if (inlineAttachments.length > 0) {
          mailgunOptions.inline = inlineAttachments.map((attachment) => ({
            filename: attachment.filename,
            data: Buffer.isBuffer(attachment.content)
              ? attachment.content
              : Buffer.from(attachment.content as string),
          }));
          
          this.logger.debug(
            `Added ${inlineAttachments.length} inline attachments: ${inlineAttachments.map(a => `${a.filename} (cid:${a.filename})`).join(', ')}`
          );
        }
      }

      if (options.headers) {
        Object.keys(options.headers).forEach((key) => {
          mailgunOptions[`h:${key}`] = options.headers![key];
        });
      }

      const response = await this.mailgun.messages.create(
        this.mailConfiguration.mailgun.domain!,
        mailgunOptions,
      );

      this.logger.log(
        `Email sent successfully via Mailgun. Message ID: ${response.id}`,
      );

      return {
        success: true,
        messageId: response.id,
        recipients: Array.isArray(options.to)
          ? options.to.map((r) => this.formatSingleRecipient(r))
          : [this.formatSingleRecipient(options.to)],
      };
    } catch (error) {
      this.logger.error('Failed to send email via Mailgun:', error);

      return {
        success: false,
        error: `Mailgun error: ${error.message}`,
      };
    }
  }

  async checkConnection(): Promise<boolean> {
    try {
      await this.mailgun.domains.get(this.mailConfiguration.mailgun.domain!);
      return true;
    } catch (error) {
      this.logger.error('Mailgun connection check failed:', error);
      return false;
    }
  }

  private formatRecipients(recipients: any): string | string[] {
    if (Array.isArray(recipients)) {
      return recipients.map((recipient) =>
        this.formatSingleRecipient(recipient),
      );
    }
    return this.formatSingleRecipient(recipients);
  }

  private formatSingleRecipient(recipient: any): string {
    if (typeof recipient === 'string') {
      return recipient;
    }
    if (recipient.name) {
      return `${recipient.name} <${recipient.email}>`;
    }
    return recipient.email;
  }
}
