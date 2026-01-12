import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import type { ReactElement } from 'react';
import { createElement } from 'react';

import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { AppConfig } from '../../config/app.config';
import { MailConfig } from '../../config/mail.config';
import { MAIL_PROVIDER_TOKEN } from './constants/mail.constants';
import { EmailUser, LoginMetadata, SendEmailOptions } from './interfaces/mail.interface';
import type { MailProvider } from './providers/mail-provider.interface';
import { LoginNotificationEmail } from './templates/LoginNotificationEmail';
import { OrganizationInvitationEmail } from './templates/OrganizationInvitationEmail';
import { PasswordResetEmail } from './templates/PasswordResetEmail';
import { VerificationEmail } from './templates/VerificationEmail';
import { WelcomeEmail } from './templates/WelcomeEmail';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailConfig: MailConfig;
  private readonly appConfig: AppConfig;

  constructor(
    @Inject(MAIL_PROVIDER_TOKEN) private readonly mailProvider: MailProvider,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {
    this.mailConfig = this.configService.getOrThrow<MailConfig>('mail');
    this.appConfig = this.configService.getOrThrow<AppConfig>('app');
    this.logger.debug('Mail service initialized');
  }

  private getUserName(user: EmailUser): string {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.firstName) {
      return user.firstName;
    }
    return user.email.split('@')[0];
  }

  async sendEmail(options: SendEmailOptions): Promise<void> {
    const startTime = Date.now();
    const recipients = Array.isArray(options.to) ? options.to.join(', ') : options.to;
    const resourceId = crypto.randomUUID();

    try {
      await this.mailProvider.sendEmail(options);
      this.logger.log(`Email sent successfully to ${recipients}`);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.MAIL.SENT,
        resourceType: 'email',
        resourceId,
        status: AuditStatus.SUCCESS,
        durationMs: Date.now() - startTime,
        metadata: {
          recipient: options.to,
          subject: options.subject,
          provider: this.mailConfig.API_MAIL_PROVIDER,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.MAIL.FAILED,
        resourceType: 'email',
        resourceId,
        status: AuditStatus.FAILURE,
        errorMessage,
        durationMs: Date.now() - startTime,
        metadata: {
          recipient: options.to,
          subject: options.subject,
          provider: this.mailConfig.API_MAIL_PROVIDER,
        },
      });

      throw error;
    }
  }

  async verifyConnection(): Promise<boolean> {
    if (!this.mailProvider.verify) {
      this.logger.warn('Provider does not support verification');
      return true;
    }
    return this.mailProvider.verify();
  }

  private async renderTemplate(component: ReactElement): Promise<{ html: string; text: string }> {
    const html = await render(component);
    const text = await render(component, { plainText: true });
    return { html, text };
  }

  async sendWelcomeEmail(user: EmailUser): Promise<void> {
    const userName = this.getUserName(user);

    const { html, text } = await this.renderTemplate(
      createElement(WelcomeEmail, {
        appName: this.mailConfig.API_MAIL_FROM_NAME,
        userName,
      }),
    );

    await this.sendEmail({
      to: user.email,
      subject: `Welcome to ${this.mailConfig.API_MAIL_FROM_NAME}!`,
      html,
      text,
    });
  }

  async sendVerificationEmail(user: EmailUser, verificationToken: string): Promise<void> {
    const userName = this.getUserName(user);
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const verificationUrl = `${baseUrl}/auth/verify?token=${verificationToken}`;

    const { html, text } = await this.renderTemplate(
      createElement(VerificationEmail, {
        appName: this.mailConfig.API_MAIL_FROM_NAME,
        userName,
        verificationUrl,
        expiresIn: '24 hours',
      }),
    );

    await this.sendEmail({
      to: user.email,
      subject: `Verify your email for ${this.mailConfig.API_MAIL_FROM_NAME}`,
      html,
      text,
    });
  }

  async sendPasswordResetEmail(user: EmailUser, resetToken: string): Promise<void> {
    const userName = this.getUserName(user);
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const resetUrl = `${baseUrl}/auth/reset-password?token=${resetToken}`;

    const { html, text } = await this.renderTemplate(
      createElement(PasswordResetEmail, {
        appName: this.mailConfig.API_MAIL_FROM_NAME,
        userName,
        resetUrl,
        expiresIn: '1 hour',
      }),
    );

    await this.sendEmail({
      to: user.email,
      subject: `Reset your password for ${this.mailConfig.API_MAIL_FROM_NAME}`,
      html,
      text,
    });
  }

  async sendLoginNotificationEmail(user: EmailUser, metadata: LoginMetadata): Promise<void> {
    const userName = this.getUserName(user);
    const formattedTime = metadata.timestamp.toLocaleString('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const { html, text } = await this.renderTemplate(
      createElement(LoginNotificationEmail, {
        appName: this.mailConfig.API_MAIL_FROM_NAME,
        userName,
        loginDetails: {
          time: formattedTime,
          device: metadata.device,
          browser: metadata.browser,
          location: metadata.location,
          ipAddress: metadata.ipAddress,
        },
      }),
    );

    await this.sendEmail({
      to: user.email,
      subject: `New Login to Your ${this.mailConfig.API_MAIL_FROM_NAME} Account`,
      html,
      text,
    });
  }

  async sendOrganizationInvitationEmail(
    user: { email: string },
    organizationName: string,
    token: string,
  ): Promise<void> {
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const invitationUrl = `${baseUrl}/invitations/accept?token=${token}`;
    const userName = user.email.split('@')[0];

    const { html, text } = await this.renderTemplate(
      createElement(OrganizationInvitationEmail, {
        appName: this.mailConfig.API_MAIL_FROM_NAME,
        userName,
        organizationName,
        invitationUrl,
        expiresIn: '7 days',
      }),
    );

    await this.sendEmail({
      to: user.email,
      subject: `You've been invited to join ${organizationName}`,
      html,
      text,
    });
  }
}
