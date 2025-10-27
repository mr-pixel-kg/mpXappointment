import {
  IsString,
  IsEnum,
  IsBoolean,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { FieldType } from '../enums/field-type.enum';
import { FieldOptionDto } from './field-option.dto';
import { FieldConditionsDto } from './field-condition.dto';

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
    type: () => [FieldOptionDto],
    required: false,
    example: [
      { label: 'Option 1', value: 'option1' },
      { label: 'Option 2', value: 'option2' },
    ],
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

  @ApiProperty({
    description:
      'Conditional logic for field behavior (visibility, required, disabled)',
    type: () => FieldConditionsDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => FieldConditionsDto)
  conditions?: FieldConditionsDto;
}
