import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  IsObject,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { FormFieldDto } from './form-field.dto';
import { StepTemplateType } from '../enums/step-template-type.enum';

export class FormStepDto {
  @ApiProperty({
    description: 'Step title',
    example: 'Personal Information',
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Technical name for step identification in conditions',
    example: 'personal_info',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    description: 'Step description',
    example: 'Please provide your personal details',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description:
      'Template type if using predefined template. Cannot be used with custom fields.',
    enum: StepTemplateType,
    required: false,
    example: 'dateTimeSelect',
  })
  @IsOptional()
  @IsEnum(StepTemplateType)
  template?: StepTemplateType;

  @ApiProperty({
    description:
      'Template configuration if using template. Only used when template is specified.',
    type: 'object',
    additionalProperties: true,
    example: {
      allowedDays: ['monday', 'tuesday', 'wednesday'],
      durations: [
        {
          label: '20min',
          value: '20',
        },
        {
          label: '40min',
          value: '40',
        },
      ],
    },
  })
  @IsOptional()
  @IsObject()
  config?: Record<string, any>;

  @ApiProperty({
    description:
      'Array of form fields for custom steps. Required when no template is specified. Cannot be used with template.',
    type: [FormFieldDto],
    required: false,
    example: [
      {
        name: 'firstName',
        label: 'First Name',
        type: 'text',
        required: true,
      },
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
      },
    ],
  })
  @ValidateIf((o) => !o.template)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldDto)
  fields?: FormFieldDto[];
}
