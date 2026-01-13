import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import { I18nService } from 'nestjs-i18n';
import type { ReactElement } from 'react';
import { createElement } from 'react';

import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { AppConfig } from '../../config/app.config';
import { MailConfig } from '../../config/mail.config';
import { MAIL_PROVIDER_TOKEN } from './constants/mail.constants';
import type {
  EmailUser,
  LoginMetadata,
  LoginNotificationEmailTranslations,
  OrganizationInvitationEmailTranslations,
  PasswordResetEmailTranslations,
  SendEmailOptions,
  VerificationEmailTranslations,
  WelcomeEmailTranslations,
} from './interfaces/mail.interface';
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
    private readonly i18n: I18nService,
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

  private getLanguage(user: EmailUser): string {
    return user.language || 'en';
  }

  private translate(key: string, lang: string, args?: Record<string, unknown>): string {
    return this.i18n.t(key, { lang, args });
  }

  async sendEmail(options: SendEmailOptions): Promise<void> {
    const startTime = Date.now();
    const recipients = Array.isArray(options.to) ? options.to.join(', ') : options.to;
    const resourceId = crypto.randomUUID();

    try {
      await this.mailProvider.sendEmail(options);
      this.logger.debug(`Email sent successfully to ${recipients}`);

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
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();

    const translations: WelcomeEmailTranslations = {
      preview: this.translate('mail.welcome.preview', lang, { appName }),
      heading: this.translate('mail.welcome.heading', lang, { appName }),
      greeting: this.translate('mail.welcome.greeting', lang, { userName }),
      body1: this.translate('mail.welcome.body1', lang, { appName }),
      body2: this.translate('mail.welcome.body2', lang),
      signature: this.translate('mail.welcome.signature', lang),
      team: this.translate('mail.welcome.team', lang, { appName }),
      footer: {
        automated: this.translate('mail.footer.automated', lang),
        copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      },
    };

    const subject = this.translate('mail.welcome.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(createElement(WelcomeEmail, { translations }));

    await this.sendEmail({
      to: user.email,
      subject,
      html,
      text,
    });
  }

  async sendVerificationEmail(user: EmailUser, verificationToken: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const verificationUrl = `${baseUrl}/auth/verify?token=${verificationToken}`;
    const expiresIn = lang === 'de' ? '24 Stunden' : '24 hours';

    const translations: VerificationEmailTranslations = {
      preview: this.translate('mail.verification.preview', lang),
      heading: this.translate('mail.verification.heading', lang),
      greeting: this.translate('mail.verification.greeting', lang, { userName }),
      body: this.translate('mail.verification.body', lang, { appName }),
      button: this.translate('mail.verification.button', lang),
      expires: this.translate('mail.verification.expires', lang, { expiresIn }),
      alternativeText: this.translate('mail.verification.alternativeText', lang),
      ignore: this.translate('mail.verification.ignore', lang),
      footer: {
        automated: this.translate('mail.footer.automated', lang),
        copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      },
    };

    const subject = this.translate('mail.verification.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(VerificationEmail, { translations, verificationUrl }),
    );

    await this.sendEmail({
      to: user.email,
      subject,
      html,
      text,
    });
  }

  async sendPasswordResetEmail(user: EmailUser, resetToken: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const resetUrl = `${baseUrl}/auth/reset-password?token=${resetToken}`;
    const expiresIn = lang === 'de' ? '1 Stunde' : '1 hour';

    const translations: PasswordResetEmailTranslations = {
      preview: this.translate('mail.passwordReset.preview', lang, { appName }),
      heading: this.translate('mail.passwordReset.heading', lang),
      greeting: this.translate('mail.passwordReset.greeting', lang, { userName }),
      body: this.translate('mail.passwordReset.body', lang, { appName }),
      button: this.translate('mail.passwordReset.button', lang),
      expires: this.translate('mail.passwordReset.expires', lang, { expiresIn }),
      alternativeText: this.translate('mail.passwordReset.alternativeText', lang),
      ignore: this.translate('mail.passwordReset.ignore', lang),
      footer: {
        automated: this.translate('mail.footer.automated', lang),
        copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      },
    };

    const subject = this.translate('mail.passwordReset.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(PasswordResetEmail, { translations, resetUrl }),
    );

    await this.sendEmail({
      to: user.email,
      subject,
      html,
      text,
    });
  }

  async sendLoginNotificationEmail(user: EmailUser, metadata: LoginMetadata): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();

    const formattedTime = metadata.timestamp.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const translations: LoginNotificationEmailTranslations = {
      preview: this.translate('mail.loginNotification.preview', lang, { appName }),
      heading: this.translate('mail.loginNotification.heading', lang),
      greeting: this.translate('mail.loginNotification.greeting', lang, { userName }),
      body: this.translate('mail.loginNotification.body', lang, { appName }),
      labels: {
        time: this.translate('mail.loginNotification.time', lang),
        device: this.translate('mail.loginNotification.device', lang),
        browser: this.translate('mail.loginNotification.browser', lang),
        location: this.translate('mail.loginNotification.location', lang),
        ip: this.translate('mail.loginNotification.ip', lang),
      },
      notYou: this.translate('mail.loginNotification.notYou', lang),
      footer: {
        automated: this.translate('mail.footer.automated', lang),
        copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      },
    };

    const subject = this.translate('mail.loginNotification.subject', lang, { appName });

    const loginDetails = {
      time: formattedTime,
      device: metadata.device,
      browser: metadata.browser,
      location: metadata.location,
      ipAddress: metadata.ipAddress,
    };

    const { html, text } = await this.renderTemplate(
      createElement(LoginNotificationEmail, { translations, loginDetails }),
    );

    await this.sendEmail({
      to: user.email,
      subject,
      html,
      text,
    });
  }

  async sendOrganizationInvitationEmail(
    user: { email: string; language?: string },
    organizationName: string,
    token: string,
    inviteCode: string,
  ): Promise<void> {
    const lang = user.language || 'en';
    const userName = user.email.split('@')[0];
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();
    const baseUrl = this.appConfig.API_WEB_URL || 'http://localhost:5173';
    const invitationUrl = `${baseUrl}/invitations/accept?token=${token}`;
    const expiresIn = lang === 'de' ? '7 Tage' : '7 days';

    const translations: OrganizationInvitationEmailTranslations = {
      preview: this.translate('mail.invitation.preview', lang, { organizationName, appName }),
      heading: this.translate('mail.invitation.heading', lang),
      greeting: this.translate('mail.invitation.greeting', lang, { userName }),
      body: this.translate('mail.invitation.body', lang, { organizationName, appName }),
      button: this.translate('mail.invitation.button', lang),
      expires: this.translate('mail.invitation.expires', lang, { expiresIn }),
      alternativeText: this.translate('mail.invitation.alternativeText', lang),
      ignore: this.translate('mail.invitation.ignore', lang),
      codeLabel: this.translate('mail.invitation.codeLabel', lang),
      codeInstruction: this.translate('mail.invitation.codeInstruction', lang),
      footer: {
        automated: this.translate('mail.footer.automated', lang),
        copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      },
    };

    const subject = this.translate('mail.invitation.subject', lang, { organizationName });

    const { html, text } = await this.renderTemplate(
      createElement(OrganizationInvitationEmail, { translations, invitationUrl, inviteCode }),
    );

    await this.sendEmail({
      to: user.email,
      subject,
      html,
      text,
    });
  }
}
