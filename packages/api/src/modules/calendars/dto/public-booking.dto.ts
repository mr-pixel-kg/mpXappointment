import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

import { AppointmentStatus } from '../../appointments/enums/appointment-status.enum';
import { AppointmentTimeKind } from '../../appointments/enums/appointment-time-kind.enum';
import { AttendeeInfo } from '../../appointments/entities/appointment.entity';
import { SchedulingPolicyDto } from './public-availability-response.dto';

export class PublicBookingSubmitDto {
  @ApiProperty({ description: 'Form submission data' })
  @IsObject()
  data: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Submission metadata (IP, user agent, etc.)' })
  @IsOptional()
  @IsObject()
  metadata?: {
    ip?: string;
    userAgent?: string;
    deviceType?: string;
    referrer?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    locale?: string;
    timezone?: string;
    bookingInstanceId?: string;
    presetToken?: string;
  };
}

export class PublicBookingFormResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  slug: string;

  @ApiProperty({
    description:
      'Canonical organization slug. May differ from the requested one when the URL was redirected.',
  })
  organization: {
    slug: string;
  };

  @ApiProperty()
  calendar: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    avatarUrl: string | null;
  };

  @ApiProperty({ description: 'Whether appointments booked via this form require confirmation' })
  confirmationRequired: boolean;

  @ApiProperty()
  form: {
    id: string;
    name: string;
    description: string | null;
    schema: Record<string, unknown> | null;
    browserTitle: string | null;
    faviconUrl: string | null;
    stepper: boolean;
  };
}

export class PublicBookingSubmissionResponseDto {
  @ApiProperty()
  submissionId: string;

  @ApiProperty()
  appointmentId: string | null;

  @ApiProperty({ enum: AppointmentStatus })
  status: AppointmentStatus;

  @ApiProperty()
  message: string;

  @ApiPropertyOptional()
  confirmationToken?: string;

  @ApiPropertyOptional()
  cancellationToken?: string;
}

export class PublicAppointmentGroupDto {
  @ApiProperty({ example: 'Anna und Ben' })
  title: string;

  @ApiProperty({ type: [String], description: 'Calendar names, host first' })
  memberNames: string[];
}

export class PublicAppointmentResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Team Meetings' })
  calendarName: string;

  @ApiProperty({ example: '2025-01-15T10:00:00.000Z' })
  start: Date;

  @ApiProperty({ example: '2025-01-15T11:00:00.000Z' })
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

  @ApiProperty({ enum: AppointmentStatus, example: AppointmentStatus.PENDING })
  status: AppointmentStatus;

  @ApiPropertyOptional({
    description: 'Attendee contact information',
    example: { firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
  })
  attendeeInfo: AttendeeInfo | null;

  @ApiPropertyOptional({ example: '2025-01-15T09:00:00.000Z' })
  confirmedAt: Date | null;

  @ApiPropertyOptional({ example: null })
  cancelledAt: Date | null;

  @ApiPropertyOptional({ type: () => SchedulingPolicyDto })
  policy?: SchedulingPolicyDto;

  @ApiPropertyOptional({ type: () => PublicAppointmentGroupDto, nullable: true })
  group?: PublicAppointmentGroupDto | null;
}
