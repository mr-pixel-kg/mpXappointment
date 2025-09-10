import {
  IsISO8601,
  IsOptional,
  ValidateNested,
  IsArray,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { AttendeeDto } from './attendee.dto';
import { BookingMetadataDto } from '@/modules/appointments/dto/booking-meta.dto';

export class CreateAppointmentDto {
  @ApiProperty({
    example: new Date().toISOString(),
    description: 'ISO8601 UTC start time of the appointment',
  })
  @IsISO8601({}, { message: 'Start time must be a valid ISO8601 date string' })
  start: string;

  @ApiProperty({
    example: new Date(new Date().getTime() + 30 * 60 * 1000).toISOString(),
    description: 'ISO8601 UTC end time of the appointment',
  })
  @IsISO8601({}, { message: 'End time must be a valid ISO8601 date string' })
  end: string;

  @ApiProperty({
    type: [AttendeeDto],
    description:
      'List of attendees (can be registered users or anonymous guests)',
    example: [
      { userId: 'uuid-user-1' },
      { firstName: 'Guest', lastName: 'User', email: 'guest@example.com' },
    ],
    required: false,
  })
  @IsArray({ message: 'Attendees must be an array' })
  @ValidateNested({ each: true })
  @Type(() => AttendeeDto)
  @IsOptional()
  attendees?: AttendeeDto[];

  @ApiProperty({
    description:
      'Technical metadata about the booking context (IP, device, source, etc.)',
    type: () => BookingMetadataDto,
    required: false,
  })
  @ValidateNested()
  @Type(() => BookingMetadataDto)
  @IsOptional()
  metadata?: BookingMetadataDto;

  @ApiProperty({
    description:
      'UUID of the form submission containing appointment details. Use this for appointments created through form submissions.',
    example: 'uuid-form-submission-id',
    required: false,
  })
  @IsUUID(4, { message: 'Form submission ID must be a valid UUID' })
  @IsOptional()
  formSubmissionId?: string;
}
