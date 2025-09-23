import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { FormStepDto } from './form-step.dto';
import { FormSettingsDto } from './form-settings.dto';

export class CreateFormDto {
  @ApiProperty({
    description: 'Form name',
    example: 'Contact Form',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Form description',
    example: 'A simple contact form',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Form settings',
    type: FormSettingsDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => FormSettingsDto)
  settings?: FormSettingsDto;

  @ApiProperty({
    description: 'Form tags',
    type: [String],
    example: ['contact', 'inquiry'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({
    description: 'Whether form is active',
    example: true,
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description: 'Whether form is published',
    example: false,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiProperty({
    description: 'Form steps - can be template-based or custom field-based',
    type: [FormStepDto],
    example: [
      {
        title: 'Select Date & Time',
        description: 'Choose your preferred appointment slot',
        template: 'dateTimeSelect',
        config: {
          allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          durations: [
            {
              label: '20min',
              value: 20,
            },
            {
              label: '40min',
              value: 40,
            },
          ],
        },
      },
      {
        title: 'Personal Information',
        description: 'Please provide your contact details',
        fields: [
          {
            name: 'firstName',
            label: 'First Name',
            type: 'text',
            required: true,
          },
          {
            name: 'lastName',
            label: 'Last Name',
            type: 'text',
            required: true,
          },
          {
            name: 'email',
            label: 'Email Address',
            type: 'email',
            required: true,
          },
          {
            name: 'phone',
            label: 'Phone Number',
            type: 'text',
            required: false,
          },
        ],
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormStepDto)
  steps: FormStepDto[];
}
