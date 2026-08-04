import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  MAX_SUBJECT_LENGTH,
  MAX_TEMPLATE_SIZE,
} from '../../mail/template-engine/template-engine.constants';
import { MailTemplateType } from '../enums/mail-template-type.enum';

export class ValidateTemplateDto {
  @ApiProperty({
    enum: MailTemplateType,
    description: 'Which transactional email the template belongs to',
  })
  @IsEnum(MailTemplateType)
  templateType: MailTemplateType;

  @ApiProperty({ description: 'Liquid template source to validate', maxLength: MAX_TEMPLATE_SIZE })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_TEMPLATE_SIZE)
  body: string;

  @ApiPropertyOptional({
    description: 'Subject line template to validate',
    maxLength: MAX_SUBJECT_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_SUBJECT_LENGTH)
  subjectTemplate?: string;
}
