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
import { FormDataUtil } from '@/common/utils/form-data.util';

@Injectable()
export class MailService implements IMailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly templateService: MailTemplateService,
    private readonly mailgunService: MailgunService,
    private readonly templateFactory: TemplateFactory,
    private readonly formDataUtil: FormDataUtil,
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
            `Mail service received ${templateAttachments.length} template attachments`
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
    const context = this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/confirmation',
    );
    const userEmail = this.extractUserEmail(appointment.formStepsData || {});

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/confirmation',
      context,
    });
  }

  async sendAppointmentPendingConfirmation(
    appointment: any,
    calendar: any,
  ): Promise<MailDeliveryResult> {
    const context = this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/pending-confirmation',
    ) as TemplateContextMap['appointments/pending-confirmation'];
    context.confirmationToken = appointment.confirmationToken;
    context.confirmationExpiresAt = appointment.confirmationExpiresAt;

    const userEmail = this.extractUserEmail(appointment.formStepsData || {});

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
    const context = this.buildAppointmentContext(
      appointment,
      calendar,
      'appointments/declined',
    );
    const userEmail = this.extractUserEmail(appointment.formStepsData || {});

    return this.sendTemplatedEmail({
      to: { email: userEmail },
      template: 'appointments/declined',
      context,
    });
  }

  private buildAppointmentContext(
    appointment: any,
    calendar: any,
    _templateType: TemplateKey,
  ): any {
    const formStepsData = appointment.formStepsData || {};
    const user = this.formDataUtil.extractUser(formStepsData);

    return {
      user,
      appointment: {
        id: appointment.id,
        title: this.formDataUtil.generateAppointmentTitle(
          formStepsData,
          calendar.name,
        ),
        start: appointment.start,
        end: appointment.end,
        location: this.formDataUtil.extractLocation(formStepsData),
        description:
          appointment.description ||
          this.formDataUtil.generateAppointmentDescription(formStepsData),
      },
      calendar: {
        id: calendar.id,
        name: calendar.name,
        description: calendar.description,
      },
      ...this.getBaseEmailContext(),
    };
  }

  private extractUserEmail(formStepsData: Record<string, any>): string {
    const email = this.formDataUtil.extractEmail(formStepsData);
    if (!email) {
      this.logger.error('No valid email found in appointment data', {
        formStepsData,
      });
      throw new Error('No valid email address found in appointment data');
    }
    return email;
  }

  private getBaseEmailContext() {
    return {
      appName:
        this.configService.get<string>('APP_NAME') || 'mpXappointment',
      appUrl: this.configService.getOrThrow<string>('app.web_url'),
      supportEmail:
        this.configService.get<string>('SUPPORT_EMAIL') ||
        this.configService.get<string>('MAIL_FROM_ADDRESS'),
      year: new Date().getFullYear(),
      timestamp: new Date(),
    };
  }
}
