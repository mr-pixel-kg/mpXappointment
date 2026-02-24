import { ApiProperty } from '@nestjs/swagger';
import { StatValueDto } from './appointment-stats.dto';

export class StatValueWithUnitDto extends StatValueDto {
  @ApiProperty({ example: '%', description: 'Unit of measurement' })
  unit: string;
}

export class StatusStatsResponseDto {
  @ApiProperty({
    type: StatValueDto,
    description: 'Appointments awaiting confirmation this month',
  })
  pendingCount: StatValueDto;

  @ApiProperty({ type: StatValueWithUnitDto, description: 'Cancellation rate percentage' })
  cancellationRate: StatValueWithUnitDto;
}
