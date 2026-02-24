import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Max, Min } from 'class-validator';

export class PublicAvailabilityQueryDto {
  @ApiProperty({
    description: 'Start date for availability range (ISO8601 date)',
    example: '2025-01-15',
    type: String,
    format: 'date',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'End date for availability range (ISO8601 date)',
    example: '2025-01-21',
    type: String,
    format: 'date',
  })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({
    description: 'Slot duration in minutes',
    example: 30,
    type: Number,
    minimum: 5,
    maximum: 480,
    default: 30,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(480)
  slotDuration?: number = 30;
}
