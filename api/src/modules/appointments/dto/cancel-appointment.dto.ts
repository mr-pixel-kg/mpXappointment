import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CancelAppointmentDto {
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
