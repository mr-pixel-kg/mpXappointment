import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

export class AuditStatsQueryDto {
  @ApiPropertyOptional({
    description: 'Start date for statistics (default: 30 days ago)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional({
    description: 'End date for statistics (default: now)',
    example: '2024-01-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  to?: string;
}
