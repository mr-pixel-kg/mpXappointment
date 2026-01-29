import { ApiProperty } from '@nestjs/swagger';
import { StatValueDto } from './appointment-stats.dto';

export class ClientStatsResponseDto {
  @ApiProperty({ type: StatValueDto, description: 'New unique clients this month' })
  newClients: StatValueDto;
}
