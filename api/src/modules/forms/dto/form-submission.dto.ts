import {
  IsObject,
  IsOptional,
  IsString,
  IsEnum,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SubmissionStatus } from '../enums/submission-status.enum';

export interface SubmissionMetadata {
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  userId?: string;
  [key: string]: any;
}

export class FormSubmissionDto {
  @ApiProperty({
    description: 'Form submission data as array of step objects',
    type: 'array',
    items: { type: 'object' },
    example: [
      {
        duration: 30,
        date: { year: 2025, month: 9, day: 21 },
        timeSlot: {
          start: '2025-09-21T06:15:00.000Z',
          end: '2025-09-21T06:45:00.000Z',
        },
      },
      {
        firstName: 'Sebastian',
        lastName: 'Stepper',
        email: 'sebastian-stepper@gmx.de',
        phone: '+4915175075602',
      },
    ],
  })
  @IsArray()
  data: any[];

  @ApiProperty({
    description: 'Additional metadata',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  metadata?: SubmissionMetadata;
}

export class FormSubmissionResponseDto {
  @ApiProperty({
    description: 'Submission ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  id: string;

  @ApiProperty({
    description: 'Form ID',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  @IsString()
  formId: string;

  @ApiProperty({
    description: 'Submission status',
    enum: SubmissionStatus,
  })
  @IsEnum(SubmissionStatus)
  status: SubmissionStatus;

  @ApiProperty({
    description: 'Success message',
    example: 'Form submitted successfully!',
    required: false,
  })
  @IsOptional()
  @IsString()
  message?: string;
}
