import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailTemplateService } from './mail-template.service';
import { MailgunService } from './mailgun.service';
import { MailHealthController } from './mail.health.controller';
import { TemplateFactory } from './templates/template.factory';
import { FormDataUtil } from '@/common/utils/form-data.util';

@Module({
  imports: [ConfigModule.forFeature(mailConfig)],
  controllers: [MailHealthController],
  providers: [
    MailService,
    MailTemplateService,
    MailgunService,
    TemplateFactory,
    FormDataUtil,
  ],
  exports: [MailService, TemplateFactory],
})
export class MailModule {}
