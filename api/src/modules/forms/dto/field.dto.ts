import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export enum FieldType {
  TEXT = 'text',
  TEXTAREA = 'textarea',
  NUMBER = 'number',
  EMAIL = 'email',
  PASSWORD = 'password',
  DATE = 'date',
  TIME = 'time',
  DATETIME = 'datetime',
  DROPDOWN = 'dropdown',
  RADIO = 'radio',
  CHECKBOX = 'checkbox',
  FILE = 'file',
  COLOR = 'color',
}

export enum ValueSourceType {
  STRING_ARRAY = 'stringArray',
  NUMBER_ARRAY = 'numberArray',
  LABEL_VALUE_ARRAY = 'labelValueArray',
}

export class LabelValueDto {
  @ApiProperty({ description: 'Display label', example: 'Premium Service' })
  @IsString()
  label: string;
  @ApiProperty({ description: 'Value to store', example: 'premium' })
  value: string | number;
}

export class ValueSourceDto {
  @ApiProperty({
    description: 'Type of value source',
    enum: ValueSourceType,
    example: ValueSourceType.LABEL_VALUE_ARRAY,
  })
  @IsEnum(ValueSourceType)
  type: ValueSourceType;
  @ApiProperty({
    description: 'Array of values based on type',
    examples: [
      ['Basic', 'Premium', 'VIP'],
      [30, 45, 60, 90],
      [
        { label: 'Basic Service', value: 'basic' },
        { label: 'Premium Service', value: 'premium' },
      ],
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object, {
    discriminator: {
      property: 'type',
      subTypes: [
        { value: String, name: ValueSourceType.STRING_ARRAY },
        { value: Number, name: ValueSourceType.NUMBER_ARRAY },
        { value: LabelValueDto, name: ValueSourceType.LABEL_VALUE_ARRAY },
      ],
    },
  })
  values: string[] | number[] | LabelValueDto[];
}

export class ValidationRuleDto {
  @ApiProperty({
    description: 'Validation rule type',
    example: 'required',
    examples: [
      'required',
      'minLength',
      'maxLength',
      'min',
      'max',
      'pattern',
      'email',
    ],
  })
  @IsString()
  @IsNotEmpty()
  rule: string;
  @ApiProperty({
    description: 'Validation rule value',
    example: true,
    examples: [true, 3, 100, '^[a-zA-Z]+$'],
  })
  value: any;
  @ApiProperty({
    description: 'Error message to display when validation fails',
    example: 'This field is required.',
  })
  @IsString()
  @IsNotEmpty()
  message: string;
}

export class FieldDto {
  @ApiProperty({
    description: 'Unique field identifier within the form',
    example: 'service_type',
  })
  @IsString()
  fieldId: string;

  @ApiProperty({
    description: 'Display label for the field',
    example: 'Service Type',
  })
  @IsString()
  label: string;

  @ApiProperty({
    description: 'Type of form field',
    enum: FieldType,
    example: FieldType.DROPDOWN,
  })
  @IsEnum(FieldType)
  type: FieldType;

  @ApiProperty({
    description: 'Placeholder text for the field',
    example: 'Select a service',
    required: false,
  })
  @IsOptional()
  @IsString()
  placeholder?: string;

  @ApiProperty({
    description: 'Whether the field is required',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiProperty({
    description: 'Value source configuration for dropdown fields',
    type: ValueSourceDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ValueSourceDto)
  valueSource?: ValueSourceDto;

  @ApiProperty({
    description: 'Array of validation rules',
    type: [ValidationRuleDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValidationRuleDto)
  validation?: ValidationRuleDto[];
}
