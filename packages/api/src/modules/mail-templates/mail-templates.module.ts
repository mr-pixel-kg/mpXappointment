import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TemplateEngineModule } from '../mail/template-engine/template-engine.module';
import { MailTemplate } from './entities/mail-template.entity';
import { MailTemplatesController } from './mail-templates.controller';
import { MailTemplatesService } from './mail-templates.service';

@Module({
  imports: [TypeOrmModule.forFeature([MailTemplate]), TemplateEngineModule],
  controllers: [MailTemplatesController],
  providers: [MailTemplatesService],
  exports: [MailTemplatesService],
})
export class MailTemplatesModule {}
