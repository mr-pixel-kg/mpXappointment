import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { IMailProvider } from './mail-provider.interface';
import { MailMessage, MailResult, MailAddress } from '../types/mail.types';

export interface SmtpConfig {
  host: string;
  port: number;
  secure?: boolean;
  auth?: {
    user: string;
    pass: string;
  };
  tls?: {
    rejectUnauthorized?: boolean;
  };
  defaults?: {
    from: MailAddress;
  };
}

@Injectable()
export class SmtpProvider implements IMailProvider {
  private readonly logger = new Logger(SmtpProvider.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly defaultFrom: MailAddress | undefined;

  constructor(private readonly config: SmtpConfig) {
    if (!config.host || !config.port) {
      throw new Error('SMTP host and port are required');
    }

    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure || false,
      auth: config.auth
        ? {
            user: config.auth.user,
            pass: config.auth.pass,
          }
        : undefined,
      tls: config.tls || {},
    });

    this.defaultFrom = config.defaults?.from;

    this.logger.log(
      `SMTP provider initialized for ${config.host}:${config.port}`,
    );
  }

  getName(): string {
    return 'smtp';
  }

  async send(message: MailMessage): Promise<MailResult> {
    try {
      const mailOptions = this.transformToNodemailerFormat(message);

      const info = await this.transporter.sendMail(mailOptions);

      this.logger.log(`Email sent via SMTP. ID: ${info.messageId}`);

      return {
        success: true,
        messageId: info.messageId,
        provider: this.getName(),
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error('Failed to send email via SMTP:', error);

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
      await this.transporter.verify();
      this.logger.log('SMTP connection verified successfully');
      return true;
    } catch (error) {
      this.logger.error('SMTP connection verification failed:', error);
      return false;
    }
  }

  private transformToNodemailerFormat(
    message: MailMessage,
  ): nodemailer.SendMailOptions {
    const mailOptions: nodemailer.SendMailOptions = {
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

    if (!mailOptions.from) {
      throw new Error('From address is required');
    }

    if (message.cc) {
      mailOptions.cc = this.formatAddresses(message.cc);
    }

    if (message.bcc) {
      mailOptions.bcc = this.formatAddresses(message.bcc);
    }

    if (message.replyTo) {
      mailOptions.replyTo = this.formatAddress(message.replyTo);
    }

    if (message.attachments && message.attachments.length > 0) {
      mailOptions.attachments = message.attachments.map((attachment) => {
        const nodemailerAttachment: any = {
          filename: attachment.filename,
          content: attachment.content,
          contentType: attachment.contentType,
        };

        if (attachment.cid) {
          nodemailerAttachment.cid = attachment.cid;
        }

        return nodemailerAttachment;
      });
    }

    if (message.headers) {
      mailOptions.headers = message.headers;
    }

    return mailOptions;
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
      return `"${address.name}" <${address.email}>`;
    }
    return address.email;
  }
}
