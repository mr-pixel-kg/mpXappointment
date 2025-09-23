import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IMailProvider } from './providers/mail-provider.interface';
import { MailTemplateService } from './mail-template.service';
import { TemplateFactory } from './templates/template.factory';
import { MailOptions, MailResult, MailMessage } from './types/mail.types';
import {
  TemplateKey,
  TemplateContextMap,
  TemplateContext,
} from './types/template.types';
import { TemplateMailOptions } from './templates/template.factory';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject('MAIL_PROVIDER') private readonly mailProvider: IMailProvider,
    private readonly templateService: MailTemplateService,
    private readonly templateFactory: TemplateFactory,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly configService: ConfigService,
  ) {
    this.logger.log(
      `Mail service initialized with provider: ${this.mailProvider.getName()}`,
    );
  }

  async sendMail(options: MailOptions): Promise<MailResult> {
    try {
      this.logger.debug(`Sending email to: ${JSON.stringify(options.to)}`);

      let message: MailMessage;

      if (options.template) {
        const rendered = await this.templateService.render(
          options.template,
          options.context || {},
        );

        message = {
          to: options.to,
          from: options.from,
          cc: options.cc,
          bcc: options.bcc,
          replyTo: options.replyTo,
          subject: rendered.subject || options.subject,
          html: rendered.html,
          text: rendered.text,
          attachments: [
            ...(options.attachments || []),
            ...(rendered.attachments || []),
          ],
          headers: options.headers,
        };
      } else {
        message = {
          to: options.to,
          from: options.from,
          cc: options.cc,
          bcc: options.bcc,
          replyTo: options.replyTo,
          subject: options.subject,
          html: options.html,
          text: options.text,
          attachments: options.attachments,
          headers: options.headers,
        };
      }

      const result = await this.mailProvider.send(message);

      if (result.success) {
        this.logger.log(
          `Email sent successfully via ${result.provider}. Message ID: ${result.messageId}`,
        );
      } else {
        this.logger.error(`Failed to send email: ${result.error}`);
      }

      return result;
    } catch (error) {
      this.logger.error('Failed to send email:', error);
      return {
        success: false,
        error: error.message,
        provider: this.mailProvider.getName(),
        timestamp: new Date(),
      };
    }
  }

  async sendTemplatedEmail<T extends TemplateKey>(
    options: TemplateMailOptions<T>,
  ): Promise<MailResult> {
    try {
      const mailOptions = this.templateFactory.create(options);
      return await this.sendMail(mailOptions);
    } catch (error) {
      this.logger.error(
        `Failed to send templated email (${options.template}):`,
        error,
      );
      return {
        success: false,
        error: error.message,
        provider: this.mailProvider.getName(),
        timestamp: new Date(),
      };
    }
  }

  async previewTemplatedEmail<T extends TemplateKey>(
    templateKey: T,
    context: TemplateContextMap[T],
  ): Promise<string> {
    try {
      const mailOptions = this.templateFactory.previewTemplate(
        templateKey,
        context,
      );
      return await this.previewMail(mailOptions);
    } catch (error) {
      this.logger.error(
        `Failed to preview templated email (${templateKey}):`,
        error,
      );
      throw error;
    }
  }

  async previewMail(options: MailOptions): Promise<string> {
    try {
      let html: string | undefined;

      if (options.template) {
        const rendered = await this.templateService.render(
          options.template,
          options.context || {},
          true,
        );
        html = rendered.html;
      } else {
        html = options.html;
      }

      return html || 'No HTML content available';
    } catch (error) {
      this.logger.error('Failed to preview email:', error);
      throw error;
    }
  }

  async checkConnection(): Promise<boolean> {
    try {
      return await this.mailProvider.verify();
    } catch (error) {
      this.logger.error('Mail service connection check failed:', error);
      return false;
    }
  }

  async previewTemplate<T extends TemplateKey>(
    templateKey: T,
    context?: Partial<TemplateContext<T>>,
  ): Promise<string> {
    try {
      return await this.previewTemplatedEmail(
        templateKey,
        (context || {}) as TemplateContext<T>,
      );
    } catch (error) {
      this.logger.error(`Failed to preview template (${templateKey}):`, error);
      throw error;
    }
  }

  async sendAppointmentConfirmation(
    appointment: any,
    calendar: any,
  ): Promise<MailResult> {
    const context = await this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/confirmation',
    );
    const userEmail = await this.extractUserEmail(appointment);

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/confirmation',
      context,
    });
  }

  async sendAppointmentCancellation(
    appointment: any,
    calendar: any,
  ): Promise<MailResult> {
    const context = await this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/cancellation',
    );
    const userEmail = await this.extractUserEmail(appointment);

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/cancellation',
      context,
    });
  }

  async sendAppointmentPendingConfirmation(
    appointment: any,
    calendar: any,
  ): Promise<MailResult> {
    const context = (await this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/pending-confirmation',
    )) as TemplateContextMap['appointments/pending-confirmation'];
    context.confirmationToken = appointment.confirmationToken;
    context.confirmationExpiresAt = appointment.confirmationExpiresAt;

    const userEmail = await this.extractUserEmail(appointment);

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/pending-confirmation',
      context,
    });
  }

  async sendAppointmentDeclined(
    appointment: any,
    calendar: any,
  ): Promise<MailResult> {
    const context = await this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/declined',
    );
    const userEmail = await this.extractUserEmail(appointment);

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/declined',
      context,
    });
  }

  private async buildAppointmentContext(
    appointment: any,
    calendar: any,
    _templateType: TemplateKey,
  ): Promise<any> {
    let user = {
      fullName: 'User',
      email: '',
      phone: '',
      firstName: '',
      lastName: '',
    };
    let title = 'Appointment';
    let location = '';
    let description = 'No details provided';

    if (appointment.formSubmission?.id) {
      try {
        const formSubmission = await this.formSubmissionService.findById(
          appointment.formSubmission.id,
        );
        if (formSubmission) {
          const extractedData =
            this.formSubmissionService.extractAppointmentData(formSubmission);
          user = {
            fullName:
              `${extractedData.firstName || ''} ${extractedData.lastName || ''}`.trim() ||
              'User',
            email: extractedData.email || '',
            phone: extractedData.phone || '',
            firstName: extractedData.firstName || '',
            lastName: extractedData.lastName || '',
          };
          title = this.formSubmissionService.generateAppointmentTitle(
            formSubmission,
            calendar.name,
          );
          location = extractedData.location || '';
          description =
            this.formSubmissionService.generateAppointmentDescription(
              formSubmission,
            );
        }
      } catch (error) {
        this.logger.warn(
          `Failed to load form submission for mail context: ${error.message}`,
        );
      }
    }

    return {
      user,
      appointment: {
        id: appointment.id,
        title,
        start: appointment.start,
        end: appointment.end,
        location,
        description: appointment.description || description,
      },
      calendar: {
        id: calendar.id,
        name: calendar.name,
        description: calendar.description,
      },
      ...this.getBaseEmailContext(),
    };
  }

  private async extractUserEmail(appointment: any): Promise<string> {
    if (appointment.formSubmission?.id) {
      try {
        const formSubmission = await this.formSubmissionService.findById(
          appointment.formSubmission.id,
        );
        if (formSubmission) {
          const extractedData =
            this.formSubmissionService.extractAppointmentData(formSubmission);
          const email = extractedData.email;
          if (email) {
            return email;
          }
        }
      } catch (error) {
        this.logger.warn(
          `Failed to extract email from form submission: ${error.message}`,
        );
      }
    }

    this.logger.error('No valid email found in appointment data');
    throw new Error('No valid email address found in appointment data');
  }

  private getBaseEmailContext() {
    return {
      appName: this.configService.get<string>('APP_NAME') || 'mpXappointment',
      appUrl: this.configService.getOrThrow<string>('api.web_url'),
      supportEmail:
        this.configService.get<string>('SUPPORT_EMAIL') ||
        this.configService.get<string>('MAIL_FROM_ADDRESS'),
      year: new Date().getFullYear(),
      timestamp: new Date(),
    };
  }
}
