import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { I18nService } from 'nestjs-i18n';

@Injectable()
export class MailService {
  constructor(
    @InjectPinoLogger(MailService.name)
    private readonly logger: PinoLogger,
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

    const expiresAtFormatted = expiresAt.toLocaleString(locale, {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/email-verification',
      context: {
        user,
        verificationUrl,
        expiresAt: expiresAtFormatted,
        greetingArgs: { name: user.firstName },
        expiresInArgs: { expiresAt: expiresAtFormatted },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
        greetingArgs: { name: user.firstName },
        i18nLang: locale,
      },
    });

    this.logger.info(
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

    const expiresAtFormatted = expiresAt.toLocaleString(locale, {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    await this.mailerService.sendMail({
      to: user.email,
      subject,
      template: 'emails/auth/password-reset',
      context: {
        user,
        resetUrl,
        expiresAt: expiresAtFormatted,
        greetingArgs: { name: user.firstName },
        expiresInArgs: { expiresAt: expiresAtFormatted },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
        titleArgs: { appName },
        greetingArgs: { name: user.firstName },
        tipArgs: { appName },
        i18nLang: locale,
      },
    });

    this.logger.info(
      `Welcome email sent to: ${user.email} (locale: ${locale})`,
    );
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
        greetingArgs: { name: user.firstName },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
    cancelledBy?: { firstName?: string },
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
        cancelledBy,
        viewUrl,
        bookingUrl,
        greetingArgs: { name: user.firstName },
        messageOtherArgs: { name: cancelledBy?.firstName },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
    calendar?: { name: string },
    appUrl?: string,
    supportEmail?: string,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const finalAppUrl = appUrl || webUrl;
    const finalSupportEmail =
      supportEmail || this.configService.get<string>('mail.defaultFrom');
    const appName = this.i18nService.translate('common.appName', {
      lang: locale,
    });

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
        calendar,
        appUrl: finalAppUrl,
        supportEmail: finalSupportEmail,
        greetingArgs: { name: user.firstName },
        footerArgs: { supportEmail: finalSupportEmail, appName },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
    supportEmail?: string,
  ): Promise<void> {
    const locale =
      user.locale || this.configService.get<string>('mail.defaultLocale', 'en');
    const finalSupportEmail =
      supportEmail || this.configService.get<string>('mail.defaultFrom');
    const appName = this.i18nService.translate('common.appName', {
      lang: locale,
    });
    const confirmationExpiresAt = expiresAt.toLocaleString(locale, {
      dateStyle: 'long',
      timeStyle: 'short',
    });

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
        confirmationExpiresAt,
        supportEmail: finalSupportEmail,
        greetingArgs: { name: user.firstName },
        expiresOnArgs: { expiresAt: confirmationExpiresAt },
        footerArgs: { supportEmail: finalSupportEmail, appName },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
        greetingArgs: { name: user.firstName },
        calendarSharedMessageArgs: {
          sharedByName: `${sharedBy.firstName} ${sharedBy.lastName}`,
          calendarName: calendar.name,
        },
        i18nLang: locale,
      },
    });

    this.logger.info(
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
        greetingArgs: { name: invitee.name },
        memberInvitedMessageArgs: {
          inviterName: `${inviter.firstName} ${inviter.lastName}`,
          organizationName: organization.name,
        },
        i18nLang: locale,
      },
    });

    this.logger.info(
      `Member invitation sent to: ${invitee.email} (locale: ${locale})`,
    );
  }
}
