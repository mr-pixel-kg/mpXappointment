import {
  IsISO8601,
  IsOptional,
  ValidateNested,
  IsArray,
  IsObject,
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
  @IsISO8601()
  start: string;

  @ApiProperty({
    example: new Date(new Date().getTime() + 30 * 60 * 1000).toISOString(),
    description: 'ISO8601 UTC end time of the appointment',
  })
  @IsISO8601()
  end: string;

  @ApiProperty({
    type: [AttendeeDto],
    description:
      'List of attendees (can be registered users or anonymous guests)',
    example: [
      { userId: 'uuid-user-1' },
      { name: 'Guest User', email: 'guest@example.com' },
    ],
  })
  @IsArray()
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
    description: 'Dynamic data collected from custom form steps.',
    example: {
      personalInfo: {
        fullName: 'Alice Doe',
        age: 28,
      },
      location: {
        branch: 'office1',
      },
    },
  })
  @IsObject()
  @IsOptional()
  formStepsData?: Record<string, any>;
}
