import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { AppointmentStatus } from '../enums/appointment-status.enum';
import { AttendeeInfo } from '../entities/appointment.entity';

export class AppointmentResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  calendarId: string;

  @ApiProperty({ example: '2025-01-15T10:00:00.000Z' })
  start: Date;

  @ApiProperty({ example: '2025-01-15T11:00:00.000Z' })
  end: Date;

  @ApiProperty({ enum: AppointmentStatus, example: AppointmentStatus.PENDING })
  status: AppointmentStatus;

  @ApiPropertyOptional({
    description: 'Attendee contact information',
    example: { firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
  })
  attendeeInfo: AttendeeInfo | null;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440002' })
  submissionId: string | null;

  @ApiPropertyOptional({ example: 'Unable to attend' })
  cancellationReason: string | null;

  @ApiPropertyOptional({ example: '2025-01-15T09:00:00.000Z' })
  confirmedAt: Date | null;

  @ApiPropertyOptional({ example: null })
  cancelledAt: Date | null;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-01-15T10:30:00.000Z' })
  updatedAt: Date;
}
