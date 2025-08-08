import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { MailService } from './mail.service';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { TemplateKey, TemplateContext } from '@/mail/types/template.types';
import { Response } from 'express';

@Auth(AuthType.None)
@Controller('mail')
export class MailHealthController {
  constructor(private readonly mailService: MailService) {}

  @Get('health')
  async checkHealth() {
    try {
      const isConnected = await this.mailService.checkConnection();

      return {
        status: isConnected ? 'healthy' : 'unhealthy',
        mailgun: isConnected,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('preview/:templateName')
  async previewTemplateGet(
    @Param('templateName') templateName: string,
    @Res() res: Response,
  ) {
    const templateKey = templateName as TemplateKey;
    await this.validateAndPreviewTemplate(templateKey, undefined, res);
  }

  @Post('preview/:templateName')
  async previewTemplatePost(
    @Param('templateName') templateName: string,
    @Body() context: Partial<TemplateContext<any>>,
    @Res() res: Response,
  ) {
    const templateKey = templateName as TemplateKey;
    await this.validateAndPreviewTemplate(templateKey, context, res);
  }

  private async validateAndPreviewTemplate<T extends TemplateKey>(
    templateKey: T,
    context: Partial<TemplateContext<T>> | undefined,
    res: Response,
  ) {
    const validTemplates: TemplateKey[] = [
      'auth/sign-up',
      'auth/email-verification',
      'auth/password-reset',
      'auth/login-notification',
      'appointments/confirmation',
      'appointments/reminder',
      'appointments/cancellation',
      'appointments/rescheduled',
      'notifications/calendar-shared',
      'notifications/member-invited',
      'notifications/system-notification',
    ];

    if (!validTemplates.includes(templateKey)) {
      throw new BadRequestException(`Unknown template: ${templateKey}`);
    }

    try {
      const html = await this.mailService.previewTemplate(templateKey, context);

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      throw new BadRequestException(
        `Failed to preview template: ${error.message}`,
      );
    }
  }
}
