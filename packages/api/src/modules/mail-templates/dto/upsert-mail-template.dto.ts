import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  MAX_SUBJECT_LENGTH,
  MAX_TEMPLATE_SIZE,
} from '../../mail/template-engine/template-engine.constants';

export class UpsertMailTemplateDto {
  @ApiProperty({
    description: 'Liquid template source for the email body',
    maxLength: MAX_TEMPLATE_SIZE,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_TEMPLATE_SIZE)
  body: string;

  @ApiPropertyOptional({ description: 'Subject line template', maxLength: MAX_SUBJECT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_SUBJECT_LENGTH)
  @Transform(({ value }: { value: string }) => value?.trim())
  subjectTemplate?: string;

  @ApiPropertyOptional({ description: 'Whether the template is used when sending mail' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
