import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  // ==================== Auth Emails ====================

  async sendEmailVerification(
    user: { firstName?: string; email: string },
    token: string,
    expiresAt: Date,
  ): Promise<void> {
    const verificationUrl = `${this.configService.getOrThrow<string>('api.web_url')}/verify-email?token=${token}`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Verify Your Email Address',
      template: 'emails/auth/email-verification',
      context: {
        user,
        verificationUrl,
        expiresAt: expiresAt.toLocaleString('en-US', {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
      },
    });

    this.logger.log(`Email verification sent to: ${user.email}`);
  }

  async sendLoginNotification(
    user: { firstName?: string; email: string },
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
    const dashboardUrl = `${this.configService.getOrThrow<string>('api.web_url')}/dashboard`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'New Login Detected',
      template: 'emails/auth/login-notification',
      context: {
        user,
        loginInfo,
        dashboardUrl,
      },
    });

    this.logger.log(`Login notification sent to: ${user.email}`);
  }

  async sendPasswordReset(
    user: { firstName?: string; email: string },
    token: string,
    expiresAt: Date,
  ): Promise<void> {
    const resetUrl = `${this.configService.getOrThrow<string>('api.web_url')}/reset-password?token=${token}`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Password Reset Request',
      template: 'emails/auth/password-reset',
      context: {
        user,
        resetUrl,
        expiresAt: expiresAt.toLocaleString('en-US', {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
      },
    });

    this.logger.log(`Password reset email sent to: ${user.email}`);
  }

  async sendSignUpWelcome(user: {
    firstName?: string;
    email: string;
  }): Promise<void> {
    const dashboardUrl = `${this.configService.getOrThrow<string>('api.web_url')}/dashboard`;
    const appName = 'mpXappointment';

    await this.mailerService.sendMail({
      to: user.email,
      subject: `Welcome to ${appName}`,
      template: 'emails/auth/sign-up',
      context: {
        user,
        dashboardUrl,
        appName,
      },
    });

    this.logger.log(`Welcome email sent to: ${user.email}`);
  }

  // ==================== Appointment Emails ====================

  async sendAppointmentConfirmation(
    user: { firstName?: string; email: string },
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
    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const cancelUrl =
      appointmentId && cancellationToken
        ? `${webUrl}/appointments/cancel/${appointmentId}?token=${cancellationToken}`
        : undefined;
    const viewUrl =
      appointmentId && calendarId && organizationId
        ? `${webUrl}/dashboard/organization/${organizationId}/calendars/${calendarId}/appointments?appointmentId=${appointmentId}`
        : undefined;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Appointment Confirmed',
      template: 'emails/appointments/confirmation',
      context: {
        user,
        appointment,
        calendar,
        cancelUrl,
        viewUrl,
      },
    });

    this.logger.log(`Appointment confirmation sent to: ${user.email}`);
  }

  async sendAppointmentCancellation(
    user: { firstName?: string; email: string },
    appointment: {
      title: string;
      date: string;
      time: string;
    },
    calendar?: { name: string; slug?: string },
    cancellationReason?: string,
    appointmentId?: string,
    calendarId?: string,
    organizationId?: string,
  ): Promise<void> {
    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const viewUrl =
      appointmentId && calendarId && organizationId
        ? `${webUrl}/dashboard/organization/${organizationId}/calendars/${calendarId}/appointments?appointmentId=${appointmentId}`
        : undefined;
    const bookingUrl = calendar?.slug ? `${webUrl}/book/${calendar.slug}` : undefined;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Appointment Cancelled',
      template: 'emails/appointments/cancellation',
      context: {
        user,
        appointment,
        calendar,
        cancellationReason,
        viewUrl,
        bookingUrl,
      },
    });

    this.logger.log(`Appointment cancellation sent to: ${user.email}`);
  }

  async sendAppointmentDeclined(
    user: { firstName?: string; email: string },
    appointment: {
      title: string;
      date: string;
      time: string;
      location?: string;
      description?: string;
    },
  ): Promise<void> {
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Appointment Declined',
      template: 'emails/appointments/declined',
      context: {
        user,
        appointment,
      },
    });

    this.logger.log(`Appointment declined notification sent to: ${user.email}`);
  }

  async sendAppointmentPendingConfirmation(
    user: { firstName?: string; email: string },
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
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Appointment Confirmation Required',
      template: 'emails/appointments/pending-confirmation',
      context: {
        user,
        appointment,
        calendar,
        confirmationUrl,
        declineUrl,
        expiresAt: expiresAt.toLocaleString('en-US', {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
      },
    });

    this.logger.log(`Pending confirmation email sent to: ${user.email}`);
  }

  async sendAppointmentReminder(
    user: { firstName?: string; email: string },
    appointment: {
      title: string;
      dateTime: string;
      duration: string;
      location?: string;
      description?: string;
    },
    reminderTime: string,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Upcoming Appointment Reminder',
      template: 'emails/appointments/reminder',
      context: {
        user,
        appointment,
        reminderTime,
      },
    });

    this.logger.log(`Appointment reminder sent to: ${user.email}`);
  }

  async sendAppointmentRescheduled(
    user: { firstName?: string; email: string },
    oldAppointment: {
      date: string;
      time: string;
    },
    newAppointment: {
      title: string;
      date: string;
      time: string;
      location?: string;
      description?: string;
    },
  ): Promise<void> {
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Appointment Rescheduled',
      template: 'emails/appointments/rescheduled',
      context: {
        user,
        oldAppointment,
        newAppointment,
      },
    });

    this.logger.log(
      `Appointment rescheduled notification sent to: ${user.email}`,
    );
  }

  // ==================== Notification Emails ====================

  async sendCalendarShared(
    user: { firstName?: string; email: string },
    sharedBy: { firstName: string; lastName: string; email: string },
    calendar: { name: string; description?: string },
    permissions: string,
  ): Promise<void> {
    const accessUrl = `${this.configService.getOrThrow<string>('api.web_url')}/calendars/${calendar.name}`;
    const calendarsUrl = `${this.configService.getOrThrow<string>('api.web_url')}/calendars`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Calendar Shared With You',
      template: 'emails/notifications/calendar-shared',
      context: {
        user,
        sharedBy,
        calendar,
        permissions,
        accessUrl,
        calendarsUrl,
      },
    });

    this.logger.log(`Calendar shared notification sent to: ${user.email}`);
  }

  async sendMemberInvited(
    invitee: { name?: string; email: string },
    inviter: { firstName: string; lastName: string; email: string },
    organization: { name: string },
    role: string,
    acceptUrl: string,
    expiresAt?: Date,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to: invitee.email,
      subject: `You're Invited to Join ${organization.name}`,
      template: 'emails/notifications/member-invited',
      context: {
        invitee,
        inviter,
        organization,
        role,
        acceptUrl,
        expiresAt: expiresAt?.toLocaleString('en-US', {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
      },
    });

    this.logger.log(`Member invitation sent to: ${invitee.email}`);
  }

  async sendSystemNotification(
    user: { firstName?: string; email: string },
    notification: {
      title: string;
      message: string;
      severity?: 'info' | 'warning' | 'error' | 'success';
    },
    actionUrl?: string,
    actionText?: string,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to: user.email,
      subject: notification.title,
      template: 'emails/notifications/system-notification',
      context: {
        user,
        notification,
        actionUrl,
        actionText,
      },
    });

    this.logger.log(`System notification sent to: ${user.email}`);
  }
}
