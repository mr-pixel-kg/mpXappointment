import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailTemplateService } from './mail-template.service';
import { MailHealthController } from './mail.health.controller';
import { TemplateFactory } from './templates/template.factory';
import { MailProviderFactory } from './providers/provider.factory';
import { FormsModule } from '@/modules/forms/forms.module';

@Module({
  imports: [ConfigModule.forFeature(mailConfig), FormsModule],
  controllers: [MailHealthController],
  providers: [
    MailProviderFactory,
    {
      provide: 'MAIL_PROVIDER',
      useFactory: (factory: MailProviderFactory) => factory.create(),
      inject: [MailProviderFactory],
    },
    MailService,
    MailTemplateService,
    TemplateFactory,
  ],
  exports: [MailService, TemplateFactory],
})
export class MailModule {}
