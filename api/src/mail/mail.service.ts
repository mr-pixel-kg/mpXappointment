import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { I18nService } from 'nestjs-i18n';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
    private readonly i18nService: I18nService,
  ) {}

  // ==================== Auth Emails ====================

  async sendEmailVerification(
    user: { firstName?: string; email: string; locale?: string },
    token: string,
    expiresAt: Date,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const verificationUrl = `${this.configService.getOrThrow<string>('api.web_url')}/verify-email?token=${token}`;

    const subject = this.i18nService.translate(
      'mail.auth.emailVerification.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/email-verification',
      context: {
        user,
        verificationUrl,
        expiresAt: expiresAt.toLocaleString(locale, {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Email verification sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendLoginNotification(
    user: { firstName?: string; email: string; locale?: string },
    loginInfo: {
      timestamp: string;
      location?: string;
      device?: string;
      browser?: string;
      os?: string;
      timezone?: string;
      language?: string;
      ip?: string;
    },
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const dashboardUrl = `${this.configService.getOrThrow<string>('api.web_url')}/dashboard`;

    const subject = this.i18nService.translate(
      'mail.auth.loginNotification.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/login-notification',
      context: {
        user,
        loginInfo,
        dashboardUrl,
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Login notification sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendPasswordReset(
    user: { firstName?: string; email: string; locale?: string },
    token: string,
    expiresAt: Date,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const resetUrl = `${this.configService.getOrThrow<string>('api.web_url')}/reset-password?token=${token}`;

    const subject = this.i18nService.translate(
      'mail.auth.passwordReset.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/password-reset',
      context: {
        user,
        resetUrl,
        expiresAt: expiresAt.toLocaleString(locale, {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Password reset email sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendSignUpWelcome(user: {
    firstName?: string;
    email: string;
    locale?: string;
  }): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const dashboardUrl = `${this.configService.getOrThrow<string>('api.web_url')}/dashboard`;
    const appName = this.i18nService.translate('common.appName', {
      lang: locale,
    });

    const subject = this.i18nService.translate('mail.auth.signUp.subject', {
      lang: locale,
      args: { appName },
    });

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/sign-up',
      context: {
        user,
        dashboardUrl,
        appName,
        i18nLang: locale,
      },
    });

    this.logger.log(`Welcome email sent to: ${user.email} (locale: ${locale})`);
  }

  // ==================== Appointment Emails ====================

  async sendAppointmentConfirmation(
    user: { firstName?: string; email: string; locale?: string },
    appointment: {
      title: string;
      date: string;
      time: string;
      location?: string;
      bookedAt?: string;
      attendees?: Array<{ name: string; email: string; initials: string }>;
    },
    calendar?: { name: string },
    appointmentId?: string,
    cancellationToken?: string,
    calendarId?: string,
    organizationId?: string,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const cancelUrl =
      appointmentId && cancellationToken
        ? `${webUrl}/appointments/cancel/${appointmentId}?token=${cancellationToken}`
        : undefined;
    const viewUrl =
      appointmentId && calendarId && organizationId
        ? `${webUrl}/dashboard/organization/${organizationId}/calendars/${calendarId}/appointments?appointmentId=${appointmentId}`
        : undefined;

    const subject = this.i18nService.translate(
      'mail.appointments.confirmation.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/appointments/confirmation',
      context: {
        user,
        appointment,
        calendar,
        cancelUrl,
        viewUrl,
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Appointment confirmation sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendAppointmentCancellation(
    user: { firstName?: string; email: string; locale?: string },
    appointment: {
      title: string;
      date: string;
      time: string;
    },
    calendar?: { name: string; slug?: string; organizationSlug?: string },
    cancellationReason?: string,
    appointmentId?: string,
    calendarId?: string,
    organizationId?: string,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const viewUrl =
      appointmentId && calendarId && organizationId
        ? `${webUrl}/dashboard/organization/${organizationId}/calendars/${calendarId}/appointments?appointmentId=${appointmentId}`
        : undefined;
    const bookingUrl =
      calendar?.slug && calendar?.organizationSlug
        ? `${webUrl}/${calendar.organizationSlug}/${calendar.slug}`
        : undefined;

    const subject = this.i18nService.translate(
      'mail.appointments.cancellation.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/appointments/cancellation',
      context: {
        user,
        appointment,
        calendar,
        cancellationReason,
        viewUrl,
        bookingUrl,
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Appointment cancellation sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendAppointmentDeclined(
    user: { firstName?: string; email: string; locale?: string },
    appointment: {
      title: string;
      date: string;
      time: string;
      location?: string;
      description?: string;
    },
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const subject = this.i18nService.translate(
      'mail.appointments.declined.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/appointments/declined',
      context: {
        user,
        appointment,
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Appointment declined notification sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendAppointmentPendingConfirmation(
    user: { firstName?: string; email: string; locale?: string },
    appointment: {
      title: string;
      date: string;
      time: string;
      location?: string;
      description?: string;
    },
    calendar: { name: string },
    confirmationUrl: string,
    declineUrl: string,
    expiresAt: Date,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const subject = this.i18nService.translate(
      'mail.appointments.pendingConfirmation.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/appointments/pending-confirmation',
      context: {
        user,
        appointment,
        calendar,
        confirmationUrl,
        declineUrl,
        expiresAt: expiresAt.toLocaleString(locale, {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Pending confirmation email sent to: ${user.email} (locale: ${locale})`,
    );
  }

  // ==================== Notification Emails ====================

  async sendCalendarShared(
    user: { firstName?: string; email: string; locale?: string },
    sharedBy: { firstName: string; lastName: string; email: string },
    calendar: { name: string; description?: string },
    permissions: string,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const accessUrl = `${this.configService.getOrThrow<string>('api.web_url')}/calendars/${calendar.name}`;
    const calendarsUrl = `${this.configService.getOrThrow<string>('api.web_url')}/calendars`;

    const subject = this.i18nService.translate(
      'mail.notifications.calendarShared.subject',
      { lang: locale },
    );

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/notifications/calendar-shared',
      context: {
        user,
        sharedBy,
        calendar,
        permissions,
        accessUrl,
        calendarsUrl,
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Calendar shared notification sent to: ${user.email} (locale: ${locale})`,
    );
  }

  async sendMemberInvited(
    invitee: { name?: string; email: string; locale?: string },
    inviter: { firstName: string; lastName: string; email: string },
    organization: { name: string },
    role: string,
    acceptUrl: string,
    expiresAt?: Date,
  ): Promise<void> {
    const locale =
      invitee.locale ||
      this.configService.get<string>('mail.defaultLocale', 'en');
    const subject = this.i18nService.translate(
      'mail.notifications.memberInvited.subject',
      {
        lang: locale,
        args: { organizationName: organization.name },
      },
    );

    await this.mailerService.sendMail({
      to: invitee.email,
      subject,
      template: 'emails/notifications/member-invited',
      context: {
        invitee,
        inviter,
        organization,
        role,
        acceptUrl,
        expiresAt: expiresAt?.toLocaleString(locale, {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
        i18nLang: locale,
      },
    });

    this.logger.log(
      `Member invitation sent to: ${invitee.email} (locale: ${locale})`,
    );
  }
}
