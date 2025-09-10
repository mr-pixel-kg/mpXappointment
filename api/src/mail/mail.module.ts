import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailTemplateService } from './mail-template.service';
import { MailgunService } from './mailgun.service';
import { MailHealthController } from './mail.health.controller';
import { TemplateFactory } from './templates/template.factory';
import { FormsModule } from '@/modules/forms/forms.module';

@Module({
  imports: [ConfigModule.forFeature(mailConfig), FormsModule],
  controllers: [MailHealthController],
  providers: [
    MailService,
    MailTemplateService,
    MailgunService,
    TemplateFactory,
  ],
  exports: [MailService, TemplateFactory],
})
export class MailModule {}
