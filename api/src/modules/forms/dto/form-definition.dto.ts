import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { StepDto } from './step.dto';

export class FormDefinitionDto {
  @ApiProperty({
    description: 'Unique form identifier',
    example: 'booking/appointment',
  })
  @IsString()
  formId: string;

  @ApiProperty({
    description: 'Form title',
    example: 'Appointment Booking Form',
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Form description',
    example: 'Book a service in a few easy steps.',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Array of form steps',
    type: [StepDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StepDto)
  steps: StepDto[];
}
