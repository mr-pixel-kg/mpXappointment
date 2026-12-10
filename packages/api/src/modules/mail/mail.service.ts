import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ms from 'ms';
import { render } from '@react-email/render';
import { Queue } from 'bullmq';
import { I18nService } from 'nestjs-i18n';
import type { ReactElement } from 'react';
import { createElement } from 'react';

import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { allDayInclusiveLastDate } from '../appointments/utils/all-day-interval';
import { AppConfig } from '../../config/app.config';
import { AuthConfig } from '../../config/auth.config';
import { MailConfig } from '../../config/mail.config';
import { InjectRegisteredQueue } from '../../queue/decorators/inject-registered-queue.decorator';
import { DEFAULT_JOB_OPTIONS, JobPriority } from '../../queue/queue.constants';
import { MAIL_PROVIDER_TOKEN } from './constants/mail.constants';
import { type LegalInfo, buildLegalInfo } from './interfaces/legal.interface';
import type { EmailJobData } from './interfaces/mail-job.interface';
import { MailTemplatesService } from '../mail-templates/mail-templates.service';
import { MailTemplateType } from '../mail-templates/enums/mail-template-type.enum';
import { TemplateEngineService } from './template-engine/template-engine.service';
import type {
  AppointmentCancelledEmailTranslations,
  AppointmentConfirmedEmailTranslations,
  AppointmentCreatedEmailTranslations,
  AppointmentEmailData,
  AppointmentOwnerNotificationTranslations,
  AttendeeEmailData,
  EmailAttachment,
  EmailUser,
  FooterTranslations,
  LoginMetadata,
  LoginNotificationEmailTranslations,
  MailTemplateContext,
  OrganizationInvitationEmailTranslations,
  PasswordResetEmailTranslations,
  SendEmailOptions,
  TwoFactorOtpEmailTranslations,
  VerificationEmailTranslations,
  WelcomeEmailTranslations,
} from './interfaces/mail.interface';
import type { MailProvider } from './providers/mail-provider.interface';
import { AppointmentCancelledEmail } from './templates/AppointmentCancelledEmail';
import { AppointmentConfirmedEmail } from './templates/AppointmentConfirmedEmail';
import { AppointmentCreatedEmail } from './templates/AppointmentCreatedEmail';
import {
  AppointmentOwnerNotificationEmail,
  OwnerNotificationEventType,
} from './templates/AppointmentOwnerNotificationEmail';
import { LoginNotificationEmail } from './templates/LoginNotificationEmail';
import { TwoFactorOtpEmail } from './templates/TwoFactorOtpEmail';
import { OrganizationInvitationEmail } from './templates/OrganizationInvitationEmail';
import { PasswordResetEmail } from './templates/PasswordResetEmail';
import { VerificationEmail } from './templates/VerificationEmail';
import { WelcomeEmail } from './templates/WelcomeEmail';

interface CustomTemplateResult {
  html: string;
  text: string;
  subject?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailConfig: MailConfig;
  private readonly appConfig: AppConfig;
  private readonly queueEnabled: boolean;

  constructor(
    @Inject(MAIL_PROVIDER_TOKEN) private readonly mailProvider: MailProvider,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly i18n: I18nService,
    @Optional() private readonly mailTemplatesService?: MailTemplatesService,
    @Optional() private readonly templateEngineService?: TemplateEngineService,
    @Optional() @InjectRegisteredQueue('MAIL') private readonly mailQueue?: Queue<EmailJobData>,
  ) {
    this.mailConfig = this.configService.getOrThrow<MailConfig>('mail');
    this.appConfig = this.configService.getOrThrow<AppConfig>('app');
    this.queueEnabled = this.mailConfig.API_MAIL_QUEUE_ENABLED && !!this.mailQueue;

    if (this.queueEnabled) {
      this.logger.debug('Mail service initialized with queue enabled');
    } else {
      this.logger.debug('Mail service initialized with direct sending');
    }
  }

  private async tryRenderCustomTemplate(
    templateType: MailTemplateType,
    language: string,
    templateContext: MailTemplateContext | undefined,
    translations: unknown,
    dataProps: Record<string, unknown>,
    templateComponent: React.FunctionComponent<Record<string, unknown>>,
  ): Promise<CustomTemplateResult | null> {
    if (!templateContext || !this.mailTemplatesService || !this.templateEngineService) {
      return null;
    }

    try {
      const template = await this.mailTemplatesService.findActiveTemplate(
        templateType,
        language,
        templateContext.organizationId,
        templateContext.formId,
      );
      if (!template) return null;

      const config = this.mailTemplatesService.getConfig(templateType);
      const variables = config.buildVariables(translations as Record<string, unknown>, dataProps);
      const customBody = await this.templateEngineService.render(template.body, variables);

      const fullElement = createElement(templateComponent, {
        translations,
        legal: this.getLegalInfo(),
        data: dataProps,
        customBody,
      } as Record<string, unknown>);

      const { html, text } = await this.renderTemplate(fullElement as ReactElement);
      const subject = template.subjectTemplate
        ? await this.templateEngineService.renderSubject(template.subjectTemplate, variables)
        : undefined;

      return { html, text, subject: subject || undefined };
    } catch (error) {
      this.logger.error(
        `Failed to render custom template (type=${templateType}, org=${templateContext.organizationId}): ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return null;
    }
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
    return user.language || 'de';
  }

  private translate(key: string, lang: string, args?: Record<string, unknown>): string {
    return this.i18n.t(key, { lang, args });
  }

  private getFooterTranslations(lang: string): FooterTranslations {
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const year = new Date().getFullYear();
    return {
      automated: this.translate('mail.footer.automated', lang),
      copyright: this.translate('mail.footer.copyright', lang, { year, appName }),
      impressumHeading: this.translate('mail.footer.impressumHeading', lang),
      privacyLinkLabel: this.translate('mail.footer.privacyLinkLabel', lang),
      ownerLabel: this.translate('mail.footer.ownerLabel', lang),
      phoneLabel: this.translate('mail.footer.phoneLabel', lang),
      emailLabel: this.translate('mail.footer.emailLabel', lang),
    };
  }

  private getLegalInfo(): LegalInfo {
    return buildLegalInfo(this.mailConfig);
  }

  private async sendEmail(
    options: SendEmailOptions,
    emailType: string,
    priority: JobPriority = JobPriority.NORMAL,
  ): Promise<void> {
    if (this.queueEnabled && this.mailQueue) {
      const correlationId = crypto.randomUUID();
      const jobData: EmailJobData = {
        options,
        type: emailType,
        priority,
        metadata: {
          correlationId,
          queuedAt: new Date(),
        },
      };

      const job = await this.mailQueue.add(emailType, jobData, {
        ...DEFAULT_JOB_OPTIONS,
        priority,
        jobId: correlationId,
      });

      this.logger.debug(
        `Email job queued: ${emailType} to ${Array.isArray(options.to) ? options.to.join(', ') : options.to} (jobId: ${job.id})`,
      );

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.MAIL.QUEUED,
        resourceType: 'email',
        resourceId: correlationId,
        correlationId,
        status: AuditStatus.SUCCESS,
        metadata: {
          emailType,
          recipient: options.to,
          subject: options.subject,
          priority,
          jobId: job.id,
        },
      });

      return;
    }

    await this.sendEmailDirect(options);
  }

  async sendEmailDirect(options: SendEmailOptions): Promise<void> {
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

    const translations: WelcomeEmailTranslations = {
      preview: this.translate('mail.welcome.preview', lang, { appName }),
      heading: this.translate('mail.welcome.heading', lang, { appName }),
      greeting: this.translate('mail.welcome.greeting', lang, { userName }),
      body1: this.translate('mail.welcome.body1', lang, { appName }),
      body2: this.translate('mail.welcome.body2', lang),
      signature: this.translate('mail.welcome.signature', lang),
      team: this.translate('mail.welcome.team', lang, { appName }),
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.welcome.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(WelcomeEmail, { translations, legal: this.getLegalInfo() }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'welcome',
      JobPriority.NORMAL,
    );
  }

  async sendVerificationEmail(user: EmailUser, verificationToken: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const baseUrl = this.appConfig.API_DASHBOARD_URL || 'http://localhost:5173';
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
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.verification.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(VerificationEmail, {
        translations,
        legal: this.getLegalInfo(),
        verificationUrl,
      }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'verification',
      JobPriority.HIGH,
    );
  }

  async sendPasswordResetEmail(user: EmailUser, resetToken: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const baseUrl = this.appConfig.API_DASHBOARD_URL || 'http://localhost:5173';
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
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.passwordReset.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(PasswordResetEmail, { translations, legal: this.getLegalInfo(), resetUrl }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'password_reset',
      JobPriority.HIGH,
    );
  }

  async sendLoginNotificationEmail(user: EmailUser, metadata: LoginMetadata): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;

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
        time: this.translate('mail.loginNotification.labels.time', lang),
        device: this.translate('mail.loginNotification.labels.device', lang),
        browser: this.translate('mail.loginNotification.labels.browser', lang),
        location: this.translate('mail.loginNotification.labels.location', lang),
        ip: this.translate('mail.loginNotification.labels.ip', lang),
      },
      notYou: this.translate('mail.loginNotification.notYou', lang),
      footer: this.getFooterTranslations(lang),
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
      createElement(LoginNotificationEmail, {
        translations,
        legal: this.getLegalInfo(),
        loginDetails,
      }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'login_notification',
      JobPriority.LOW,
    );
  }

  async sendTwoFactorOtpEmail(user: EmailUser, otpCode: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const otpExpiresMs = ms(
      this.configService.getOrThrow<AuthConfig>('auth')
        .API_2FA_EMAIL_OTP_EXPIRES_IN as ms.StringValue,
    );
    const otpMinutes = Math.round(otpExpiresMs / 60_000);
    const expiresIn = lang === 'de' ? `${otpMinutes} Minuten` : `${otpMinutes} minutes`;

    const translations: TwoFactorOtpEmailTranslations = {
      preview: this.translate('mail.twoFactorOtp.preview', lang),
      heading: this.translate('mail.twoFactorOtp.heading', lang),
      greeting: this.translate('mail.twoFactorOtp.greeting', lang, { userName }),
      body: this.translate('mail.twoFactorOtp.body', lang, { appName }),
      codeLabel: this.translate('mail.twoFactorOtp.codeLabel', lang),
      expires: this.translate('mail.twoFactorOtp.expires', lang, { expiresIn }),
      ignore: this.translate('mail.twoFactorOtp.ignore', lang),
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.twoFactorOtp.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(TwoFactorOtpEmail, { translations, legal: this.getLegalInfo(), otpCode }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'two_factor_otp',
      JobPriority.HIGH,
    );
  }

  async sendTwoFactorSetupEmail(user: EmailUser, otpCode: string): Promise<void> {
    const lang = this.getLanguage(user);
    const userName = this.getUserName(user);
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const otpExpiresMs = ms(
      this.configService.getOrThrow<AuthConfig>('auth')
        .API_2FA_EMAIL_OTP_EXPIRES_IN as ms.StringValue,
    );
    const otpMinutes = Math.round(otpExpiresMs / 60_000);
    const expiresIn = lang === 'de' ? `${otpMinutes} Minuten` : `${otpMinutes} minutes`;

    const translations: TwoFactorOtpEmailTranslations = {
      preview: this.translate('mail.twoFactorSetup.preview', lang),
      heading: this.translate('mail.twoFactorSetup.heading', lang),
      greeting: this.translate('mail.twoFactorSetup.greeting', lang, { userName }),
      body: this.translate('mail.twoFactorSetup.body', lang, { appName }),
      codeLabel: this.translate('mail.twoFactorSetup.codeLabel', lang),
      expires: this.translate('mail.twoFactorSetup.expires', lang, { expiresIn }),
      ignore: this.translate('mail.twoFactorSetup.ignore', lang),
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.twoFactorSetup.subject', lang, { appName });

    const { html, text } = await this.renderTemplate(
      createElement(TwoFactorOtpEmail, { translations, legal: this.getLegalInfo(), otpCode }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'two_factor_setup',
      JobPriority.HIGH,
    );
  }

  async sendOrganizationInvitationEmail(
    user: { email: string; firstName?: string; language?: string },
    organizationName: string,
    token: string,
    inviteCode: string,
  ): Promise<void> {
    const lang = user.language || 'de';
    const appName = this.mailConfig.API_MAIL_FROM_NAME;
    const baseUrl = this.appConfig.API_DASHBOARD_URL || 'http://localhost:5173';
    const invitationUrl = `${baseUrl}/invitations/accept?token=${token}`;
    const expiresIn = lang === 'de' ? '7 Tage' : '7 days';

    const greetingKey = user.firstName
      ? 'mail.invitation.greetingWithName'
      : 'mail.invitation.greeting';

    const translations: OrganizationInvitationEmailTranslations = {
      preview: this.translate('mail.invitation.preview', lang, { organizationName, appName }),
      heading: this.translate('mail.invitation.heading', lang),
      greeting: this.translate(greetingKey, lang, { userName: user.firstName }),
      body: this.translate('mail.invitation.body', lang, { organizationName, appName }),
      button: this.translate('mail.invitation.button', lang),
      expires: this.translate('mail.invitation.expires', lang, { expiresIn }),
      alternativeText: this.translate('mail.invitation.alternativeText', lang),
      ignore: this.translate('mail.invitation.ignore', lang),
      codeLabel: this.translate('mail.invitation.codeLabel', lang),
      codeInstruction: this.translate('mail.invitation.codeInstruction', lang),
      footer: this.getFooterTranslations(lang),
    };

    const subject = this.translate('mail.invitation.subject', lang, { organizationName });

    const { html, text } = await this.renderTemplate(
      createElement(OrganizationInvitationEmail, {
        translations,
        legal: this.getLegalInfo(),
        invitationUrl,
        inviteCode,
      }),
    );

    await this.sendEmail(
      {
        to: user.email,
        subject,
        html,
        text,
      },
      'organization_invitation',
      JobPriority.NORMAL,
    );
  }

  private getAttendeeName(attendee: AttendeeEmailData): string {
    if (attendee.firstName && attendee.lastName) {
      return `${attendee.firstName} ${attendee.lastName}`;
    }
    if (attendee.firstName) {
      return attendee.firstName;
    }
    return attendee.email.split('@')[0];
  }

  private formatAppointmentDate(appointment: AppointmentEmailData, lang: string): string {
    const locale = lang === 'de' ? 'de-DE' : 'en-US';
    const { timezone } = appointment;

    if (appointment.allDay) {
      const first = new Date(`${appointment.allDay.startDate}T00:00:00Z`);
      const last = new Date(`${allDayInclusiveLastDate(appointment.allDay)}T00:00:00Z`);

      if (first.getTime() === last.getTime()) {
        return first.toLocaleDateString(locale, {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          timeZone: 'UTC',
        });
      }

      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }).formatRange(first, last);
    }

    const { start, end } = appointment;
    const dayFormatter = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: timezone,
    });

    if (dayFormatter.format(start) === dayFormatter.format(end)) {
      return start.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: timezone,
      });
    }

    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: timezone,
    }).formatRange(start, end);
  }

  private formatAppointmentTime(appointment: AppointmentEmailData, lang: string): string {
    if (appointment.allDay) {
      return this.translate('mail.common.allDay', lang);
    }

    const locale = lang === 'de' ? 'de-DE' : 'en-US';
    const { start, end, timezone } = appointment;

    const startTime = start.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone,
    });
    const endTime = end.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone,
    });
    return `${startTime} - ${endTime}`;
  }

  async sendAppointmentCreatedEmail(
    attendee: AttendeeEmailData,
    appointment: AppointmentEmailData,
    confirmationUrl?: string,
    cancellationUrl?: string,
    icsAttachment?: EmailAttachment,
    templateContext?: MailTemplateContext,
  ): Promise<void> {
    const lang = attendee.language || 'de';
    const userName = this.getAttendeeName(attendee);
    const isPending = appointment.status === 'pending';

    const appointmentDate = this.formatAppointmentDate(appointment, lang);
    const appointmentTime = this.formatAppointmentTime(appointment, lang);

    const translations: AppointmentCreatedEmailTranslations = {
      preview: isPending
        ? this.translate('mail.appointmentCreated.previewPending', lang)
        : this.translate('mail.appointmentCreated.preview', lang),
      previewPending: this.translate('mail.appointmentCreated.previewPending', lang),
      heading: isPending
        ? this.translate('mail.appointmentCreated.headingPending', lang)
        : this.translate('mail.appointmentCreated.heading', lang),
      headingPending: this.translate('mail.appointmentCreated.headingPending', lang),
      greeting: this.translate('mail.appointmentCreated.greeting', lang, { userName }),
      bodyConfirmed: this.translate('mail.appointmentCreated.bodyConfirmed', lang),
      bodyPending: this.translate('mail.appointmentCreated.bodyPending', lang),
      body: isPending
        ? this.translate('mail.appointmentCreated.bodyPending', lang)
        : this.translate('mail.appointmentCreated.bodyConfirmed', lang),
      details: {
        dateLabel: this.translate('mail.appointmentCreated.details.dateLabel', lang),
        timeLabel: this.translate('mail.appointmentCreated.details.timeLabel', lang),
        calendarLabel: this.translate('mail.appointmentCreated.details.calendarLabel', lang),
        meetingLinkLabel: this.translate('mail.appointmentCreated.details.meetingLinkLabel', lang),
        joinMeetingButton: this.translate(
          'mail.appointmentCreated.details.joinMeetingButton',
          lang,
        ),
      },
      confirmButton: this.translate('mail.appointmentCreated.confirmButton', lang),
      cancelButton: this.translate('mail.appointmentCreated.cancelButton', lang),
      confirmNote: this.translate('mail.appointmentCreated.confirmNote', lang),
      cancelNote: this.translate('mail.appointmentCreated.cancelNote', lang),
      footer: this.getFooterTranslations(lang),
    };

    const defaultSubject = isPending
      ? this.translate('mail.appointmentCreated.subjectPending', lang, {
          calendarName: appointment.calendarName,
        })
      : this.translate('mail.appointmentCreated.subject', lang, {
          calendarName: appointment.calendarName,
        });

    const dataProps = {
      isPending,
      appointmentDate,
      appointmentTime,
      calendarName: appointment.calendarName,
      confirmationUrl,
      cancellationUrl: cancellationUrl || undefined,
      onlineMeetingUrl: appointment.onlineMeetingUrl,
    };

    const customResult = await this.tryRenderCustomTemplate(
      MailTemplateType.APPOINTMENT_CREATED,
      lang,
      templateContext,
      translations,
      dataProps,
      AppointmentCreatedEmail as unknown as React.FunctionComponent<Record<string, unknown>>,
    );

    const { html, text } =
      customResult ??
      (await this.renderTemplate(
        createElement(AppointmentCreatedEmail, {
          translations,
          legal: this.getLegalInfo(),
          data: dataProps,
        }),
      ));
    const subject = customResult?.subject ?? defaultSubject;

    await this.sendEmail(
      {
        to: attendee.email,
        subject,
        html,
        text,
        attachments: icsAttachment ? [icsAttachment] : undefined,
      },
      'appointment_created',
      JobPriority.LOW,
    );
  }

  async sendAppointmentConfirmedEmail(
    attendee: AttendeeEmailData,
    appointment: AppointmentEmailData,
    cancellationUrl?: string,
    icsAttachment?: EmailAttachment,
    templateContext?: MailTemplateContext,
  ): Promise<void> {
    const lang = attendee.language || 'de';
    const userName = this.getAttendeeName(attendee);

    const appointmentDate = this.formatAppointmentDate(appointment, lang);
    const appointmentTime = this.formatAppointmentTime(appointment, lang);

    const translations: AppointmentConfirmedEmailTranslations = {
      preview: this.translate('mail.appointmentConfirmed.preview', lang),
      heading: this.translate('mail.appointmentConfirmed.heading', lang),
      greeting: this.translate('mail.appointmentConfirmed.greeting', lang, { userName }),
      body: this.translate('mail.appointmentConfirmed.body', lang),
      details: {
        dateLabel: this.translate('mail.appointmentConfirmed.details.dateLabel', lang),
        timeLabel: this.translate('mail.appointmentConfirmed.details.timeLabel', lang),
        calendarLabel: this.translate('mail.appointmentConfirmed.details.calendarLabel', lang),
        meetingLinkLabel: this.translate(
          'mail.appointmentConfirmed.details.meetingLinkLabel',
          lang,
        ),
        joinMeetingButton: this.translate(
          'mail.appointmentConfirmed.details.joinMeetingButton',
          lang,
        ),
      },
      cancelButton: this.translate('mail.appointmentConfirmed.cancelButton', lang),
      cancelNote: this.translate('mail.appointmentConfirmed.cancelNote', lang),
      footer: this.getFooterTranslations(lang),
    };

    const defaultSubject = this.translate('mail.appointmentConfirmed.subject', lang, {
      calendarName: appointment.calendarName,
    });

    const dataProps = {
      appointmentDate,
      appointmentTime,
      calendarName: appointment.calendarName,
      cancellationUrl: cancellationUrl || undefined,
      onlineMeetingUrl: appointment.onlineMeetingUrl,
    };

    const customResult = await this.tryRenderCustomTemplate(
      MailTemplateType.APPOINTMENT_CONFIRMED,
      lang,
      templateContext,
      translations,
      dataProps,
      AppointmentConfirmedEmail as unknown as React.FunctionComponent<Record<string, unknown>>,
    );

    const { html, text } =
      customResult ??
      (await this.renderTemplate(
        createElement(AppointmentConfirmedEmail, {
          translations,
          legal: this.getLegalInfo(),
          data: dataProps,
        }),
      ));
    const subject = customResult?.subject ?? defaultSubject;

    await this.sendEmail(
      {
        to: attendee.email,
        subject,
        html,
        text,
        attachments: icsAttachment ? [icsAttachment] : undefined,
      },
      'appointment_confirmed',
      JobPriority.LOW,
    );
  }

  async sendAppointmentCancelledEmail(
    attendee: AttendeeEmailData,
    appointment: AppointmentEmailData,
    reason?: string,
    icsAttachment?: EmailAttachment,
    templateContext?: MailTemplateContext,
  ): Promise<void> {
    const lang = attendee.language || 'de';
    const userName = this.getAttendeeName(attendee);

    const appointmentDate = this.formatAppointmentDate(appointment, lang);
    const appointmentTime = this.formatAppointmentTime(appointment, lang);

    const translations: AppointmentCancelledEmailTranslations = {
      preview: this.translate('mail.appointmentCancelled.preview', lang),
      heading: this.translate('mail.appointmentCancelled.heading', lang),
      greeting: this.translate('mail.appointmentCancelled.greeting', lang, { userName }),
      body: this.translate('mail.appointmentCancelled.body', lang),
      details: {
        dateLabel: this.translate('mail.appointmentCancelled.details.dateLabel', lang),
        timeLabel: this.translate('mail.appointmentCancelled.details.timeLabel', lang),
        calendarLabel: this.translate('mail.appointmentCancelled.details.calendarLabel', lang),
      },
      reasonLabel: this.translate('mail.appointmentCancelled.reasonLabel', lang),
      rebookText: this.translate('mail.appointmentCancelled.rebookText', lang),
      footer: this.getFooterTranslations(lang),
    };

    const defaultSubject = this.translate('mail.appointmentCancelled.subject', lang, {
      calendarName: appointment.calendarName,
    });

    const dataProps = {
      appointmentDate,
      appointmentTime,
      calendarName: appointment.calendarName,
      reason,
    };

    const customResult = await this.tryRenderCustomTemplate(
      MailTemplateType.APPOINTMENT_CANCELLED,
      lang,
      templateContext,
      translations,
      dataProps,
      AppointmentCancelledEmail as unknown as React.FunctionComponent<Record<string, unknown>>,
    );

    const { html, text } =
      customResult ??
      (await this.renderTemplate(
        createElement(AppointmentCancelledEmail, {
          translations,
          legal: this.getLegalInfo(),
          data: dataProps,
        }),
      ));
    const subject = customResult?.subject ?? defaultSubject;

    await this.sendEmail(
      {
        to: attendee.email,
        subject,
        html,
        text,
        attachments: icsAttachment ? [icsAttachment] : undefined,
      },
      'appointment_cancelled',
      JobPriority.LOW,
    );
  }

  async sendAppointmentOwnerNotification(
    owner: EmailUser,
    attendee: AttendeeEmailData,
    appointment: AppointmentEmailData,
    eventType: OwnerNotificationEventType,
    dashboardUrl: string,
    cancelledBy?: 'attendee' | 'admin',
    reason?: string,
    icsAttachment?: EmailAttachment,
    templateContext?: MailTemplateContext,
  ): Promise<void> {
    const lang = this.getLanguage(owner);
    const ownerName = this.getUserName(owner);
    const attendeeName = this.getAttendeeName(attendee);

    const appointmentDate = this.formatAppointmentDate(appointment, lang);
    const appointmentTime = this.formatAppointmentTime(appointment, lang);

    const eventTypeKey = `mail.appointmentOwnerNotification.${eventType}`;

    const translations: AppointmentOwnerNotificationTranslations = {
      preview: this.translate(`${eventTypeKey}.preview`, lang),
      heading: this.translate(`${eventTypeKey}.heading`, lang),
      greeting: this.translate('mail.appointmentOwnerNotification.greeting', lang, {
        userName: ownerName,
      }),
      body: this.translate(`${eventTypeKey}.body`, lang, {
        calendarName: appointment.calendarName,
      }),
      cancelledByLabel: this.translate('mail.appointmentOwnerNotification.cancelledByLabel', lang),
      cancelledByAttendee: this.translate(
        'mail.appointmentOwnerNotification.cancelledByAttendee',
        lang,
      ),
      cancelledByAdmin: this.translate('mail.appointmentOwnerNotification.cancelledByAdmin', lang),
      reasonLabel: this.translate('mail.appointmentOwnerNotification.reasonLabel', lang),
      attendeeDetails: {
        label: this.translate('mail.appointmentOwnerNotification.attendeeDetails.label', lang),
        emailLabel: this.translate(
          'mail.appointmentOwnerNotification.attendeeDetails.emailLabel',
          lang,
        ),
        phoneLabel: this.translate(
          'mail.appointmentOwnerNotification.attendeeDetails.phoneLabel',
          lang,
        ),
        companyLabel: this.translate(
          'mail.appointmentOwnerNotification.attendeeDetails.companyLabel',
          lang,
        ),
      },
      appointmentDetails: {
        dateLabel: this.translate(
          'mail.appointmentOwnerNotification.appointmentDetails.dateLabel',
          lang,
        ),
        timeLabel: this.translate(
          'mail.appointmentOwnerNotification.appointmentDetails.timeLabel',
          lang,
        ),
        calendarLabel: this.translate(
          'mail.appointmentOwnerNotification.appointmentDetails.calendarLabel',
          lang,
        ),
        meetingLinkLabel: this.translate(
          'mail.appointmentOwnerNotification.appointmentDetails.meetingLinkLabel',
          lang,
        ),
        joinMeetingButton: this.translate(
          'mail.appointmentOwnerNotification.appointmentDetails.joinMeetingButton',
          lang,
        ),
      },
      viewButton: this.translate('mail.appointmentOwnerNotification.viewButton', lang),
      footer: this.getFooterTranslations(lang),
    };

    const defaultSubject = this.translate(`${eventTypeKey}.subject`, lang, { attendeeName });

    const dataProps = {
      eventType,
      attendeeName,
      attendeeEmail: attendee.email,
      attendeePhone: attendee.phone,
      attendeeCompany: attendee.company,
      appointmentDate,
      appointmentTime,
      calendarName: appointment.calendarName,
      dashboardUrl,
      cancelledBy,
      reason,
      onlineMeetingUrl: appointment.onlineMeetingUrl,
    };

    const customResult = await this.tryRenderCustomTemplate(
      MailTemplateType.APPOINTMENT_OWNER_NOTIFICATION,
      lang,
      templateContext,
      translations,
      dataProps,
      AppointmentOwnerNotificationEmail as unknown as React.FunctionComponent<
        Record<string, unknown>
      >,
    );

    const { html, text } =
      customResult ??
      (await this.renderTemplate(
        createElement(AppointmentOwnerNotificationEmail, {
          translations,
          legal: this.getLegalInfo(),
          data: dataProps,
        }),
      ));
    const subject = customResult?.subject ?? defaultSubject;

    await this.sendEmail(
      {
        to: owner.email,
        subject,
        html,
        text,
        attachments: icsAttachment ? [icsAttachment] : undefined,
      },
      'appointment_owner_notification',
      JobPriority.LOW,
    );
  }
}
