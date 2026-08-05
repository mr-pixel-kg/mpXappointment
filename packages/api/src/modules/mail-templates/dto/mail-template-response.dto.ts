import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MailTemplateResolvedFrom } from '../enums/mail-template-resolved-from.enum';
import { MailTemplateType } from '../enums/mail-template-type.enum';

export class MailTemplateResponseDto {
  @ApiProperty({ description: 'Template identifier, empty when the built-in default is returned' })
  id: string;

  @ApiProperty({
    enum: MailTemplateType,
    description: 'Which transactional email this template renders',
  })
  templateType: MailTemplateType;

  @ApiPropertyOptional({
    description:
      'Language code the template applies to, null when it is shared across all languages',
  })
  language: string | null;

  @ApiProperty({
    enum: ['language', 'shared', 'default'],
    description:
      'Which tier answered the lookup: a language-specific row, the shared row, or the built-in default',
  })
  resolvedFrom: MailTemplateResolvedFrom;

  @ApiPropertyOptional({
    description: 'Subject line template, null when the built-in subject is used',
  })
  subjectTemplate: string | null;

  @ApiProperty({ description: 'Liquid template source for the email body' })
  body: string;

  @ApiProperty({ description: 'Whether the template is used when sending mail' })
  isActive: boolean;

  @ApiProperty({
    description:
      'True when this is the built-in default rather than a saved customization, derived from resolvedFrom',
  })
  isDefault: boolean;

  @ApiProperty({ description: 'Creation timestamp, null for built-in defaults' })
  createdAt: Date | null;

  @ApiProperty({ description: 'Last update timestamp, null for built-in defaults' })
  updatedAt: Date | null;
}
