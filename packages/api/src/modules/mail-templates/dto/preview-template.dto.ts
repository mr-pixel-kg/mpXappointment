import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  MAX_SUBJECT_LENGTH,
  MAX_TEMPLATE_SIZE,
  SUPPORTED_TEMPLATE_LANGUAGES,
} from '../../mail/template-engine/template-engine.constants';
import type { SupportedTemplateLanguage } from '../../mail/template-engine/template-engine.constants';
import { MailTemplateType } from '../enums/mail-template-type.enum';

export class PreviewTemplateDto {
  @ApiProperty({ enum: MailTemplateType, description: 'Which transactional email to preview' })
  @IsEnum(MailTemplateType)
  templateType: MailTemplateType;

  @ApiProperty({
    enum: SUPPORTED_TEMPLATE_LANGUAGES,
    description: 'Language used for the sample translations',
  })
  @IsIn(SUPPORTED_TEMPLATE_LANGUAGES)
  language: SupportedTemplateLanguage;

  @ApiProperty({ description: 'Liquid template source to render', maxLength: MAX_TEMPLATE_SIZE })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_TEMPLATE_SIZE)
  body: string;

  @ApiPropertyOptional({
    description: 'Subject line template to render alongside the body',
    maxLength: MAX_SUBJECT_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_SUBJECT_LENGTH)
  @Transform(({ value }: { value: string }) => value?.trim())
  subjectTemplate?: string;
}
