import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MailTemplateType } from '../enums/mail-template-type.enum';

export class TemplateVariableNodeDto {
  @ApiProperty({ description: 'Property name of this variable' })
  name: string;

  @ApiProperty({ description: 'Full path used to reference the variable inside a template' })
  path: string;

  @ApiProperty({
    description: 'Value type of the variable',
    enum: ['string', 'number', 'boolean', 'object', 'array'],
  })
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';

  @ApiPropertyOptional({
    description: 'Nested variables for objects and arrays',
    type: [TemplateVariableNodeDto],
  })
  children?: TemplateVariableNodeDto[];
}

export class TemplateVariablesResponseDto {
  @ApiProperty({ enum: MailTemplateType, description: 'Template type the variables belong to' })
  templateType: MailTemplateType;

  @ApiProperty({ description: 'Localized label variables', type: [TemplateVariableNodeDto] })
  translations: TemplateVariableNodeDto[];

  @ApiProperty({ description: 'Appointment data variables', type: [TemplateVariableNodeDto] })
  data: TemplateVariableNodeDto[];
}
