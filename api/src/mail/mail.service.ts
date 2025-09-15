import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IMailService } from './interfaces/mail.interface';
import { MailTemplateService } from './mail-template.service';
import { MailgunService } from './mailgun.service';
import { TemplateFactory } from './templates/template.factory';
import { MailOptions, MailDeliveryResult } from './types/mail.types';
import {
  TemplateKey,
  TemplateContextMap,
  TemplateContext,
} from './types/template.types';
import { TemplateMailOptions } from './templates/template.factory';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';

@Injectable()
export class MailService implements IMailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly templateService: MailTemplateService,
    private readonly mailgunService: MailgunService,
    private readonly templateFactory: TemplateFactory,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly configService: ConfigService,
  ) {}

  async sendMail(options: MailOptions): Promise<MailDeliveryResult> {
    try {
      this.logger.debug(`Sending email to: ${JSON.stringify(options.to)}`);

      let html: string | undefined;
      let text: string | undefined;
      let subject = options.subject;

      let templateAttachments: any[] = [];
      if (options.template) {
        const rendered = await this.templateService.render(
          options.template,
          options.context || {},
        );
        html = rendered.html;
        text = rendered.text;
        subject = rendered.subject || subject;
        templateAttachments = rendered.attachments || [];

        if (templateAttachments.length > 0) {
          this.logger.debug(
            `Mail service received ${templateAttachments.length} template attachments`,
          );
        }
      } else {
        html = options.html;
        text = options.text;
      }

      const enhancedOptions: MailOptions = {
        ...options,
        subject,
        html,
        text,
        attachments: [...(options.attachments || []), ...templateAttachments],
      };

      const result = await this.mailgunService.sendMail(enhancedOptions);

      if (result.success) {
        this.logger.log(
          `Email sent successfully via Mailgun. Message ID: ${result.messageId}`,
        );
      }

      return result;
    } catch (error) {
      this.logger.error('Failed to send email:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async sendTemplatedEmail<T extends TemplateKey>(
    options: TemplateMailOptions<T>,
  ): Promise<MailDeliveryResult> {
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
      return await this.mailgunService.checkConnection();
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
  ): Promise<MailDeliveryResult> {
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
  ): Promise<MailDeliveryResult> {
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
  ): Promise<MailDeliveryResult> {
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
  ): Promise<MailDeliveryResult> {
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
            fullName: extractedData.user.fullName,
            email: extractedData.user.email || '',
            phone: extractedData.user.phone || '',
            firstName: extractedData.user.firstName || '',
            lastName: extractedData.user.lastName || '',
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
          const email = extractedData.user.email || extractedData.email;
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
