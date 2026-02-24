import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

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
}

export class UpcomingAppointmentDto {
  @ApiProperty({ format: 'uuid', description: 'Appointment ID' })
  id: string;

  @ApiProperty({ type: Date, description: 'Appointment start time' })
  start: Date;

  @ApiProperty({ type: Date, description: 'Appointment end time' })
  end: Date;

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
}

export class UpcomingStatsResponseDto {
  @ApiProperty({ type: [UpcomingAppointmentDto], description: 'Upcoming appointments' })
  appointments: UpcomingAppointmentDto[];
}
