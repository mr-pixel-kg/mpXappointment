import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

import { IsTimeFormat } from '../validators/is-time-format.validator';

export class UpdateAvailabilityScheduleDto {
  @ApiPropertyOptional({ example: '09:00', description: 'Start time in HH:mm format' })
  @IsString()
  @IsOptional()
  @IsTimeFormat()
  startTime?: string;

  @ApiPropertyOptional({ example: '17:00', description: 'End time in HH:mm format' })
  @IsString()
  @IsOptional()
  @IsTimeFormat()
  endTime?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
