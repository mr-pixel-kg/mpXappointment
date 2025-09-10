import { IsString, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FormSubmissionMetaDto {
  @ApiProperty({
    description: 'Submission timestamp',
    example: '2025-06-01T12:00:00Z',
    required: false,
  })
  @IsOptional()
  @IsString()
  submittedAt?: string;

  @ApiProperty({
    description: 'Client identifier',
    example: 'web-123',
    required: false,
  })
  @IsOptional()
  @IsString()
  clientId?: string;

  [key: string]: any;
}

export class FormSubmissionDto {
  @ApiProperty({
    description: 'Form identifier',
    example: 'booking/appointment',
  })
  @IsString()
  formId: string;

  @ApiProperty({
    description: 'Form field values',
    example: {
      service_type: 'haircut',
      service_level: 'Premium',
      service_duration: 45,
      appointment_date: '2025-06-20',
      appointment_time: '14:30',
      full_name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+1234567890',
    },
  })
  @IsObject()
  values: Record<string, any>;

  @ApiProperty({
    description: 'Submission metadata',
    type: FormSubmissionMetaDto,
    required: false,
  })
  @IsOptional()
  @IsObject()
  meta?: FormSubmissionMetaDto;
}

export class ValidationErrorDto {
  @ApiProperty({
    description: 'Field identifier that failed validation',
    example: 'email',
  })
  @IsString()
  fieldId: string;

  @ApiProperty({
    description: 'Validation error message',
    example: 'Invalid email format.',
  })
  @IsString()
  message: string;
}

export class FormSubmissionResponseDto {
  @ApiProperty({
    description: 'Submission success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Submission identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  @IsOptional()
  submissionId?: string;

  @ApiProperty({
    description: 'Validation errors if any',
    type: [ValidationErrorDto],
    required: false,
  })
  @IsOptional()
  errors?: ValidationErrorDto[];

  @ApiProperty({
    description: 'Response message',
    example: 'Form submitted successfully',
    required: false,
  })
  @IsOptional()
  message?: string;
}
