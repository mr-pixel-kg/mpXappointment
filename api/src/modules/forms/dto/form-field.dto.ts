import {
  IsString,
  IsEnum,
  IsBoolean,
  IsOptional,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FieldType } from '../enums/field-type.enum';

export class FieldOptionDto {
  @ApiProperty({
    description: 'Option label',
    example: 'Option 1',
  })
  @IsString()
  label: string;

  @ApiProperty({
    description: 'Option value',
    example: 'option1',
  })
  value: string | number | boolean;
}

export class FormFieldDto {
  @ApiProperty({
    description: 'Field identifier',
    example: 'firstName',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Field label for display',
    example: 'First Name',
  })
  @IsString()
  label: string;

  @ApiProperty({
    description: 'Field type',
    enum: FieldType,
    example: FieldType.TEXT,
  })
  @IsEnum(FieldType)
  type: FieldType;

  @ApiProperty({
    description: 'Whether field is required',
    example: true,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiProperty({
    description: 'Field options for select, radio, checkbox types',
    oneOf: [
      { type: 'array', items: { type: 'string' } },
      { type: 'array', items: { $ref: '#/components/schemas/FieldOptionDto' } },
    ],
    required: false,
  })
  @IsOptional()
  @IsArray()
  options?: FieldOptionDto[] | string[];

  @ApiProperty({
    description: 'Default value for the field',
    required: false,
  })
  @IsOptional()
  defaultValue?: any;
}
