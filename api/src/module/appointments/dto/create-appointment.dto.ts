import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsDateString,
  ValidateNested,
  ArrayUnique,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AttendeeDto {
  @ApiProperty({ example: 'John Doe', description: 'Name of the attendee' })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'john@example.com',
    description: 'Email of the attendee',
  })
  @IsEmail()
  email: string;
}

export class CreateAppointmentDto {
  @ApiProperty({
    example: 'Team Meeting',
    description: 'Title of the appointment',
  })
  @IsString()
  title: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2025-09-09T13:00:00.000Z',
    description: 'Start date and time of the appointment',
  })
  @IsDateString()
  startDateTime: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2025-09-09T13:30:00.000Z',
    description: 'End date and time of the appointment',
  })
  @IsDateString()
  endDateTime: Date;

  @ApiPropertyOptional({
    example: 'Discuss project milestones',
    description: 'Description of the appointment',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    type: [AttendeeDto],
    description: 'List of attendees',
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttendeeDto)
  @ArrayUnique((attendee: AttendeeDto) => attendee.email)
  attendees?: AttendeeDto[];
}
