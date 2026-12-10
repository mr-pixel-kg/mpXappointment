import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

import { AppointmentTimeKind } from '../../../appointments/enums/appointment-time-kind.enum';

export class UpcomingQueryDto {
  @ApiPropertyOptional({
    default: 5,
    minimum: 1,
    maximum: 20,
    description: 'Number of upcoming appointments to return',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  @Type(() => Number)
  limit?: number;
}

export class AttendeeInfoDto {
  @ApiPropertyOptional({ example: 'John', description: 'First name' })
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe', description: 'Last name' })
  lastName?: string;

  @ApiPropertyOptional({ example: 'john@example.com', description: 'Email address' })
  email?: string;

  @ApiPropertyOptional({ example: '+1234567890', description: 'Phone number' })
  phone?: string;

  @ApiPropertyOptional({ example: 'Mr', description: 'Salutation' })
  salutation?: string;

  @ApiPropertyOptional({ example: 'Acme Inc.', description: 'Company' })
  company?: string;

  @ApiPropertyOptional({ example: 'Marketing Manager', description: 'Job title' })
  jobTitle?: string;

  @ApiPropertyOptional({ example: 'https://example.com', description: 'Website' })
  website?: string;

  @ApiPropertyOptional({ example: '123 Main Street', description: 'Street address' })
  street?: string;

  @ApiPropertyOptional({ example: '10001', description: 'Postal code' })
  postalCode?: string;

  @ApiPropertyOptional({ example: 'New York', description: 'City' })
  city?: string;

  @ApiPropertyOptional({ example: 'United States', description: 'Country' })
  country?: string;
}

export class UpcomingAppointmentDto {
  @ApiProperty({ format: 'uuid', description: 'Appointment ID' })
  id: string;

  @ApiProperty({ type: Date, description: 'Appointment start time' })
  start: Date;

  @ApiProperty({ type: Date, description: 'Appointment end time' })
  end: Date;

  @ApiProperty({ enum: AppointmentTimeKind, example: AppointmentTimeKind.TIMED })
  timeKind: AppointmentTimeKind;

  @ApiProperty({
    nullable: true,
    description: 'First all-day date, null for timed appointments',
    example: null,
  })
  startDate: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Exclusive end date: the day after the last all-day date. Null for timed',
    example: null,
  })
  endDate: string | null;

  @ApiProperty({ example: 'pending', description: 'Appointment status' })
  status: string;

  @ApiPropertyOptional({
    type: AttendeeInfoDto,
    nullable: true,
    description: 'Attendee information',
  })
  attendeeInfo: AttendeeInfoDto | null;

  @ApiProperty({ format: 'uuid', description: 'Calendar ID' })
  calendarId: string;

  @ApiProperty({ example: 'My Calendar', description: 'Calendar name' })
  calendarName: string;

  @ApiProperty({ type: Date, description: 'When the appointment was created' })
  createdAt: Date;

  @ApiPropertyOptional({
    type: Date,
    nullable: true,
    description: 'When the appointment was confirmed',
  })
  confirmedAt: Date | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Group the appointment belongs to, if it was booked through a group booking link',
  })
  groupId: string | null;
}

export class UpcomingStatsResponseDto {
  @ApiProperty({ type: [UpcomingAppointmentDto], description: 'Upcoming appointments' })
  appointments: UpcomingAppointmentDto[];
}
