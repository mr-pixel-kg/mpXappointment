import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CancelAppointmentDto {
  @ApiProperty({
    description: 'Cancellation token for unauthenticated cancellations',
    example: 'abc123-def456-ghi789',
    required: false,
  })
  @IsString()
  @IsOptional()
  cancellationToken?: string;

  @ApiProperty({
    description: 'Reason for cancelling the appointment',
    example: 'Client requested cancellation',
    required: false,
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  cancellationReason?: string;
}
