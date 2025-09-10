import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsObject,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { FieldDto } from './field.dto';
import { FormTemplate } from '../templates';

export enum StepType {
  DYNAMIC = 'dynamic',
  TEMPLATE = 'template',
}

export class StepDto {
  @ApiProperty({
    description: 'Unique step identifier within the form',
    example: 'select_service',
  })
  @IsString()
  stepId: string;

  @ApiProperty({
    description: 'Display title for the step',
    example: 'Select Service',
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Description or instructions for the step',
    example: 'Choose the service you want to book.',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description:
      'Type of step - dynamic renders from fields, template uses specialized UI',
    enum: StepType,
    example: StepType.DYNAMIC,
  })
  @IsEnum(StepType)
  type: StepType;

  @ApiProperty({
    description: 'Template name for template steps',
    example: 'DateTimePicker',
    enum: FormTemplate,
    required: false,
  })
  @ValidateIf((obj) => obj.type === StepType.TEMPLATE)
  @IsEnum(FormTemplate, {
    message: 'Template name must be one of the predefined templates',
  })
  templateName?: FormTemplate;

  @ApiProperty({
    description: 'Template configuration for specialized UI components',
    example: {
      minDate: '2025-01-01',
      maxDate: '2025-12-31',
      timeIntervalMinutes: 15,
    },
    required: false,
  })
  @IsOptional()
  @IsObject()
  templateConfig?: Record<string, any>;

  @ApiProperty({
    description: 'Array of fields in this step',
    type: [FieldDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FieldDto)
  fields: FieldDto[];
}
